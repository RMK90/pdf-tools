/**
 * How a file is split (docs/tools/split.md). Each part is one file: a set of pages, from 0. A page
 * belongs to at most one part, so pages next to each other in two parts never run together.
 *
 * In every way but "pick", the parts are the stretches between cuts: they hold every page, in the
 * order of the document. With "pick", people put pages into files one by one.
 */
export type SplitWay = 'cuts' | 'every' | 'pages' | 'size' | 'bookmarks' | 'pick';

export interface SplitPlan {
  readonly way: SplitWay;
  /** Pages in each file, for "every". */
  readonly every: number;
  /** The size of a file at most, in MB, for "size". */
  readonly limit: number;
  readonly parts: readonly (readonly number[])[];
  /** The part that chosen pages go into, with "pick". */
  readonly active: number;
  /** The first page of each stretch that makes no file. */
  readonly out: ReadonlySet<number>;
  /** The engine is still working out where files of this size end. */
  readonly isWaiting: boolean;
  /** Exactly as the chosen way made it, with nothing changed by hand. */
  readonly isAsMade: boolean;
}

export type PartEdit =
  /** Puts a page into the active part, or takes it out if it is there. */
  | { readonly type: 'toggle'; readonly page: number }
  /** Puts every page from one to the other into the active part. */
  | { readonly type: 'add-run'; readonly from: number; readonly to: number }
  /** Starts a part at the end, with a page if given, and makes it active. */
  | { readonly type: 'new-part'; readonly page?: number }
  | { readonly type: 'activate'; readonly part: number }
  | { readonly type: 'delete-part'; readonly part: number }
  | { readonly type: 'move-part'; readonly from: number; readonly to: number }
  /** The pages typed for a part. They replace its pages. */
  | { readonly type: 'set-pages'; readonly part: number; readonly pages: readonly number[] }
  | { readonly type: 'way'; readonly way: SplitWay }
  /** Cuts after a page, or takes the cut there away. */
  | { readonly type: 'cut'; readonly after: number }
  /** Makes no file of a stretch, or makes one again. */
  | { readonly type: 'leave-out'; readonly part: number }
  | { readonly type: 'every'; readonly every: number }
  | { readonly type: 'limit'; readonly limit: number }
  /** What the engine worked out for a size, because only it knows how large files get. */
  | {
      readonly type: 'sized';
      readonly limit: number;
      readonly parts: readonly (readonly number[])[] | undefined;
    }
  /** Puts the pages in no part into a new part. */
  | { readonly type: 'rest' }
  | { readonly type: 'clear' };

export interface PartContext {
  /** Pages in the file. */
  readonly count: number;
  /** Pages that top-level bookmarks lead to, from 0, in order. */
  readonly chapters: readonly number[];
}

/** A page taken from another part, to be said. Parts are counted from 0, as they were before. */
export interface MovedPage {
  readonly page: number;
  readonly from: number;
}

export interface PartsEdited {
  readonly plan: SplitPlan;
  readonly moved: readonly MovedPage[];
}

/** In MB, as the interface counts them: a mail that takes 10 MB takes a file of this size. */
const FIRST_LIMIT = 10;

/** Pages are picked for each file, and none is yet. */
export const emptyPlan = (): SplitPlan => ({
  way: 'pick',
  every: 2,
  limit: FIRST_LIMIT,
  parts: [[]],
  active: 0,
  out: new Set(),
  isWaiting: false,
  isAsMade: false,
});

/** One stretch with every page, waiting for its first cut. */
export const startPlan = (count: number): SplitPlan => ({
  ...emptyPlan(),
  way: 'cuts',
  parts: [range(0, count - 1)],
});

export function editParts(plan: SplitPlan, edit: PartEdit, context: PartContext): PartsEdited {
  if (edit.type === 'way') return { plan: goAnotherWay(plan, edit.way, context), moved: [] };
  if (plan.way === 'pick') return editPicked(plan, edit, context);
  return { plan: editCuts(plan, edit, context), moved: [] };
}

function goAnotherWay(plan: SplitPlan, way: SplitWay, context: PartContext): SplitPlan {
  if (way === plan.way) return plan;
  const { every, limit } = plan;
  if (way === 'pick') {
    const files = plan.parts.length > 1 ? outputParts(plan) : [];
    return { ...emptyPlan(), every, limit, ...(files.length > 0 ? { parts: files } : {}) };
  }
  // What cannot be shown as cuts is gone: people were asked first.
  const cuts = plan.way === 'pick' ? (asCuts(plan, context.count) ?? wholeOf(context)) : plan;
  const { parts, out } = cuts;
  const base = { ...emptyPlan(), way, every, limit, parts, out };
  return way === 'cuts' ? base : remade(base, context);
}

/** The cuts as the chosen way places them. */
function remade(plan: SplitPlan, { count, chapters }: PartContext): SplitPlan {
  const made = (starts: readonly number[]): SplitPlan => ({
    ...plan,
    parts: between([0, ...starts], count),
    out: new Set(),
    isWaiting: false,
    isAsMade: true,
  });
  switch (plan.way) {
    case 'every':
      return made(range(1, Math.ceil(count / plan.every) - 1).map((part) => part * plan.every));
    case 'pages':
      return made(range(1, count - 1));
    case 'bookmarks':
      return made(chapterStarts({ count, chapters }));
    case 'size':
      return { ...plan, isWaiting: true, isAsMade: true };
    case 'cuts':
    case 'pick':
      return plan;
  }
}

function editCuts(
  plan: SplitPlan,
  edit: Exclude<PartEdit, { type: 'way' }>,
  context: PartContext,
): SplitPlan {
  const { parts, out } = plan;
  switch (edit.type) {
    case 'cut': {
      const { after } = edit;
      if (plan.isWaiting || !isPage(after, context) || after === context.count - 1) return plan;
      const index = parts.findIndex((part) => after <= (part.at(-1) ?? -1));
      const part = parts[index] ?? [];
      const [first = 0] = part;
      const next = parts[index + 1];
      const left = new Set(out);
      if (after === part.at(-1)) {
        if (next === undefined) return plan;
        // Pages next to a file join it, unless both were left out.
        if (!left.delete(next[0] ?? 0)) left.delete(first);
        return byHand(plan, [...part, ...next], index, 2, left);
      }
      if (left.has(first)) left.add(after + 1);
      const at = after - first + 1;
      return byHand(plan, part.slice(0, at), index, 1, left, part.slice(at));
    }
    case 'leave-out': {
      const first = parts[edit.part]?.[0];
      if (first === undefined || parts.length === 1) return plan;
      const left = new Set(out);
      if (!left.delete(first)) left.add(first);
      return { ...plan, out: left, isAsMade: false };
    }
    case 'every':
      if (plan.way !== 'every' || edit.every === plan.every) return plan;
      return remade({ ...plan, every: Math.max(1, Math.floor(edit.every)) }, context);
    case 'limit':
      if (plan.way !== 'size' || edit.limit === plan.limit) return plan;
      return remade({ ...plan, limit: edit.limit }, context);
    case 'sized':
      if (!plan.isWaiting || edit.limit !== plan.limit) return plan;
      // Without an answer the cuts stay as they were.
      if (edit.parts === undefined) return { ...plan, isWaiting: false };
      return { ...plan, parts: edit.parts, out: new Set(), isWaiting: false };
    case 'clear':
      return { ...startPlan(context.count), every: plan.every, limit: plan.limit };
    default:
      return plan;
  }
}

/** Puts one or two stretches in the place of others, as someone asked for by hand. */
function byHand(
  plan: SplitPlan,
  part: readonly number[],
  at: number,
  replaced: number,
  out: ReadonlySet<number>,
  second?: readonly number[],
): SplitPlan {
  const parts = [...plan.parts];
  parts.splice(at, replaced, part, ...(second === undefined ? [] : [second]));
  return { ...plan, parts, out, isAsMade: false };
}

/** The same files as stretches between cuts. Undefined if they are none. */
function asCuts({ parts }: SplitPlan, count: number): Pick<SplitPlan, 'parts' | 'out'> | undefined {
  const files = parts.filter((part) => part.length > 0);
  const starts: number[] = [];
  const out = new Set<number>();
  let next = 0;
  for (const file of files) {
    const [first = 0] = file;
    const last = file.at(-1) ?? 0;
    if (first < next || last - first + 1 !== file.length) return undefined;
    if (first > next) {
      starts.push(next);
      out.add(next);
    }
    starts.push(first);
    next = last + 1;
  }
  if (files.length === 0) return wholeOf({ count });
  if (next < count) {
    starts.push(next);
    out.add(next);
  }
  return { parts: between(starts, count), out };
}

const wholeOf = ({ count }: Pick<PartContext, 'count'>) => ({
  parts: [range(0, count - 1)],
  out: new Set<number>(),
});

/** Whether picked files would be gone in any other way: scattered pages, or files in another order. */
export const isLostAsCuts = (plan: SplitPlan): boolean =>
  plan.way === 'pick' && asCuts(plan, 0) === undefined;

/** Where top-level bookmarks begin a file, apart from the first page, which always begins one. */
export const chapterStarts = ({ count, chapters }: PartContext): number[] =>
  [...new Set(chapters.filter((page) => page > 0 && page < count))].sort((a, b) => a - b);

/** Every page, in stretches that begin at these pages. */
function between(starts: readonly number[], count: number): number[][] {
  return starts.map((start, index) => range(start, (starts[index + 1] ?? count) - 1));
}

function editPicked(
  plan: SplitPlan,
  edit: Exclude<PartEdit, { type: 'way' }>,
  context: PartContext,
): PartsEdited {
  const unchanged = { plan, moved: [] };
  const { parts, active } = plan;
  /** Drops parts left empty, except the active one, and keeps the active part pointed at. */
  const done = (
    next: readonly (readonly number[])[],
    at: number,
    moved: readonly MovedPage[],
  ): PartsEdited => ({ plan: { ...plan, ...withoutEmpty(next, at) }, moved });
  /** Puts pages into one part, taking them from the parts that had them. */
  const gather = (
    from: readonly (readonly number[])[],
    into: number,
    pages: readonly number[],
    at = into,
  ): PartsEdited => {
    const taking = new Set(pages);
    const moved: MovedPage[] = [];
    const next = from.map((part, index) => {
      if (index === into) return part;
      const kept = part.filter((page) => !taking.has(page));
      for (const page of part) if (taking.has(page)) moved.push({ page, from: index });
      return kept;
    });
    const merged = [...new Set([...(next[into] ?? []), ...pages])].sort((a, b) => a - b);
    return done(replace(next, into, merged), at, moved);
  };
  switch (edit.type) {
    case 'toggle': {
      if (!isPage(edit.page, context)) return unchanged;
      const current = parts[active] ?? [];
      if (current.includes(edit.page)) {
        return done(replace(parts, active, without(current, [edit.page])), active, []);
      }
      return gather(parts, active, [edit.page]);
    }
    case 'add-run': {
      const [first, last] = edit.from < edit.to ? [edit.from, edit.to] : [edit.to, edit.from];
      const pages = range(Math.max(first, 0), Math.min(last, context.count - 1));
      return pages.length === 0 ? unchanged : gather(parts, active, pages);
    }
    case 'new-part': {
      const added = [...parts, []];
      if (edit.page === undefined || !isPage(edit.page, context)) {
        return done(added, parts.length, []);
      }
      return gather(added, parts.length, [edit.page]);
    }
    case 'activate':
      return parts[edit.part] === undefined ? unchanged : done(parts, edit.part, []);
    case 'delete-part': {
      if (parts[edit.part] === undefined) return unchanged;
      const left = parts.filter((_, index) => index !== edit.part);
      if (left.length === 0) return { plan: cleared(plan), moved: [] };
      const next = active > edit.part ? active - 1 : Math.min(active, left.length - 1);
      return done(left, next, []);
    }
    case 'move-part': {
      const moving = parts[edit.from];
      if (moving === undefined || parts[edit.to] === undefined) return unchanged;
      const order = parts.map((_, index) => index).filter((index) => index !== edit.from);
      order.splice(edit.to, 0, edit.from);
      return done(
        order.map((index) => parts[index] ?? []),
        order.indexOf(active),
        [],
      );
    }
    case 'set-pages': {
      if (parts[edit.part] === undefined) return unchanged;
      const pages = edit.pages.filter((page) => isPage(page, context));
      return gather(replace(parts, edit.part, []), edit.part, pages, active);
    }
    case 'rest': {
      const rest = unassigned(plan, context.count);
      if (rest.length === 0) return unchanged;
      return done([...parts.filter((part) => part.length > 0), rest], Infinity, []);
    }
    case 'clear':
      return { plan: cleared(plan), moved: [] };
    default:
      return unchanged;
  }
}

const cleared = ({ every, limit }: SplitPlan): SplitPlan => ({ ...emptyPlan(), every, limit });

/** The pages in no part, in order. */
export function unassigned(plan: SplitPlan, count: number): number[] {
  const owned = new Set(plan.parts.flat());
  return range(0, count - 1).filter((page) => !owned.has(page));
}

/** Whether a part makes a file. */
const isFile = ({ out }: SplitPlan, part: readonly number[]) =>
  part.length > 0 && !out.has(part[0] ?? -1);

/** The files to make, in order. */
export function outputParts(plan: SplitPlan): number[][] {
  return plan.parts.filter((part) => isFile(plan, part)).map((part) => [...part]);
}

/**
 * What the grid shows of each page: the number of its file, from 0, as the results are numbered, or
 * that it is left out. Pages in no file are missing, and so are all of them while nothing is cut.
 */
export function drawnParts(plan: SplitPlan): Map<number, number | 'out'> {
  const drawn = new Map<number, number | 'out'>();
  if (plan.way !== 'pick' && plan.parts.length === 1) return drawn;
  let file = 0;
  for (const part of plan.parts) {
    // An empty file has its number while pages are picked for it.
    const shown = plan.way === 'pick' || isFile(plan, part) ? file++ : 'out';
    for (const page of part) drawn.set(page, shown);
  }
  return drawn;
}

export type SplitProblem =
  'parts.needsOne' | 'parts.needsCut' | 'parts.needsFile' | 'parts.onePage' | 'parts.measuring';

/** Why there is nothing to make yet. */
export function splitProblem(plan: SplitPlan, count: number): SplitProblem | undefined {
  if (plan.way === 'pick') return outputParts(plan).length === 0 ? 'parts.needsOne' : undefined;
  if (count === 1) return 'parts.onePage';
  if (plan.isWaiting) return 'parts.measuring';
  if (plan.parts.length === 1) return 'parts.needsCut';
  return plan.out.size === plan.parts.length ? 'parts.needsFile' : undefined;
}

function withoutEmpty(parts: readonly (readonly number[])[], active: number) {
  const current = Math.min(active, parts.length - 1);
  const kept: (readonly number[])[] = [];
  let next = 0;
  for (const [index, part] of parts.entries()) {
    if (index === current) next = kept.length;
    if (part.length > 0 || index === current) kept.push(part);
  }
  return { parts: kept, active: next };
}

const isPage = (page: number, { count }: PartContext) =>
  Number.isInteger(page) && page >= 0 && page < count;

const range = (first: number, last: number) =>
  Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => first + index);

const without = (part: readonly number[], pages: readonly number[]) =>
  part.filter((page) => !pages.includes(page));

const replace = (
  parts: readonly (readonly number[])[],
  index: number,
  part: readonly number[],
): (readonly number[])[] => parts.map((current, at) => (at === index ? part : current));
