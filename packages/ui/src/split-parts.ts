/**
 * Splitting into parts that people build (docs/tools/pages.md). Each part is one file: a set of
 * pages, from 0, kept in the order of the document. A page belongs to at most one part, so pages
 * next to each other in different parts never run together.
 */
export interface SplitPlan {
  readonly parts: readonly (readonly number[])[];
  /** The part that chosen pages go into. */
  readonly active: number;
}

export type SplitPreset = 'every' | 'bookmarks' | 'pages';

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
  | { readonly type: 'preset'; readonly preset: SplitPreset; readonly every?: number }
  /** Parts that the engine worked out, because only it knows how large they get. */
  | {
      readonly type: 'preset';
      readonly preset: 'size';
      readonly parts: readonly (readonly number[])[];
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
  readonly problem?: 'no-bookmarks';
}

export const emptyPlan = (): SplitPlan => ({ parts: [[]], active: 0 });

export function editParts(plan: SplitPlan, edit: PartEdit, context: PartContext): PartsEdited {
  const unchanged = { plan, moved: [] };
  const { parts, active } = plan;
  switch (edit.type) {
    case 'toggle': {
      if (!isPage(edit.page, context)) return unchanged;
      const current = parts[active] ?? [];
      if (current.includes(edit.page)) {
        return done(replace(parts, active, without(current, [edit.page])), active, []);
      }
      return gather(plan, active, [edit.page]);
    }
    case 'add-run': {
      const [first, last] = edit.from < edit.to ? [edit.from, edit.to] : [edit.to, edit.from];
      const pages = range(Math.max(first, 0), Math.min(last, context.count - 1));
      return pages.length === 0 ? unchanged : gather(plan, active, pages);
    }
    case 'new-part': {
      const added = { parts: [...parts, []], active: parts.length };
      if (edit.page === undefined || !isPage(edit.page, context)) {
        return done(added.parts, added.active, []);
      }
      return gather(added, added.active, [edit.page]);
    }
    case 'activate':
      return parts[edit.part] === undefined ? unchanged : done(parts, edit.part, []);
    case 'delete-part': {
      if (parts[edit.part] === undefined) return unchanged;
      const left = parts.filter((_, index) => index !== edit.part);
      if (left.length === 0) return { plan: emptyPlan(), moved: [] };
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
      const cleared = { parts: replace(parts, edit.part, []), active };
      return gather(cleared, edit.part, pages, active);
    }
    case 'preset': {
      if (edit.preset === 'size') return { plan: { parts: edit.parts, active: 0 }, moved: [] };
      const made = presetParts(edit, context);
      if (made === undefined) return { ...unchanged, problem: 'no-bookmarks' };
      return { plan: { parts: made, active: 0 }, moved: [] };
    }
    case 'rest': {
      const rest = unassigned(plan, context.count);
      if (rest.length === 0) return unchanged;
      return done([...parts.filter((part) => part.length > 0), rest], Infinity, []);
    }
    case 'clear':
      return { plan: emptyPlan(), moved: [] };
  }
}

/** The pages in no part, in order. */
export function unassigned(plan: SplitPlan, count: number): number[] {
  const owned = new Set(plan.parts.flat());
  return range(0, count - 1).filter((page) => !owned.has(page));
}

/** The files to make: every part with pages, in order. */
export function outputParts(plan: SplitPlan): number[][] {
  return plan.parts.filter((part) => part.length > 0).map((part) => [...part]);
}

/** The part of each page, by page, for drawing the grid. */
export function partOfPages(plan: SplitPlan): Map<number, number> {
  const owners = new Map<number, number>();
  for (const [index, part] of plan.parts.entries()) {
    for (const page of part) owners.set(page, index);
  }
  return owners;
}

/** Puts pages into one part, taking them from the parts that had them. */
function gather(
  plan: SplitPlan,
  into: number,
  pages: readonly number[],
  active = into,
): PartsEdited {
  const taking = new Set(pages);
  const moved: MovedPage[] = [];
  const parts = plan.parts.map((part, index) => {
    if (index === into) return part;
    const kept = part.filter((page) => !taking.has(page));
    for (const page of part) if (taking.has(page)) moved.push({ page, from: index });
    return kept;
  });
  const target = parts[into] ?? [];
  const merged = [...new Set([...target, ...pages])].sort((a, b) => a - b);
  return done(replace(parts, into, merged), active, moved);
}

/** Drops parts left empty, except the active one, and keeps the active part pointed at. */
function done(parts: readonly (readonly number[])[], active: number, moved: readonly MovedPage[]) {
  const last = parts.length - 1;
  const current = Math.min(active, last);
  const kept: (readonly number[])[] = [];
  let next = 0;
  for (const [index, part] of parts.entries()) {
    if (index === current) next = kept.length;
    if (part.length > 0 || index === current) kept.push(part);
  }
  return { plan: { parts: kept, active: next }, moved };
}

function presetParts(
  { preset, every = 1 }: { preset: SplitPreset; every?: number },
  { count, chapters }: PartContext,
): number[][] | undefined {
  const pages = range(0, count - 1);
  if (preset === 'pages') return pages.map((page) => [page]);
  if (preset === 'every') {
    const size = Math.max(1, Math.floor(every));
    return range(0, Math.ceil(count / size) - 1).map((part) =>
      pages.slice(part * size, (part + 1) * size),
    );
  }
  const starts = [...new Set(chapters.filter((page) => page > 0 && page < count))].sort(
    (a, b) => a - b,
  );
  if (chapters.length === 0) return undefined;
  const bounds = [0, ...starts, count];
  return bounds.slice(0, -1).map((start, index) => pages.slice(start, bounds[index + 1]));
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
