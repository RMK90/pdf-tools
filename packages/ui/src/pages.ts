import { formatRanges, pagesIn, parseRanges, type RangeError } from './ranges.ts';
import { editParts, outputParts, startPlan, type PartEdit, type SplitPlan } from './split-parts.ts';

export type Rotation = 0 | 90 | 180 | 270;

/** A page of the document, where it is now. "page" is its number in the document, from 0. */
export interface PageItem {
  readonly page: number;
  /** Added to the rotation the page has in the file. */
  readonly rotation: Rotation;
  /** Marked to be left out, while reordering. */
  readonly removed?: boolean;
  /** Somebody moved this one. The pages that made room for it are not marked. */
  readonly moved?: true;
}

/** As the page appears in the file, before any turn added here. */
export interface PageShape {
  readonly width: number;
  readonly height: number;
}

/**
 * What choosing a page means in a tool: keep it, take it out, or let the buttons act on it. With
 * "some", the tool works on the chosen pages, and on all of them while none is chosen.
 */
export type PageChoice = 'keep' | 'remove' | 'act' | 'parts' | 'some';

/** What undo and redo go back and forth over. Choosing pages is not part of it. */
export interface Arrangement {
  readonly items: readonly PageItem[];
  readonly plan: SplitPlan;
}

export interface PagesState {
  /** In their present order. */
  readonly items: readonly PageItem[];
  /** By number in the document, from 0. Pages from elsewhere have the numbers after those of the file. */
  readonly shapes: readonly PageShape[];
  /** How many pages the file itself has. */
  readonly own: number;
  /** Of each copy of a page, by its number, the page that it is a copy of. That one is never a copy itself. */
  readonly copies: ReadonlyMap<number, number>;
  /** Pages that top-level bookmarks lead to, from 0, in order. */
  readonly chapters: readonly number[];
  /** The chosen pages, by number in the document. */
  readonly selected: ReadonlySet<number>;
  /** The field of ranges, as typed. Follows the choice whenever the choice changes otherwise. */
  readonly rangeText: string;
  /** An empty field is not a mistake. */
  readonly rangeError:
    { readonly error: Exclude<RangeError, 'empty'>; readonly part: string } | undefined;
  /** The position that shift-click and shift-arrow choose from. */
  readonly anchor: number | undefined;
  /** The parts of a split (packages/ui/src/split-parts.ts). */
  readonly plan: SplitPlan;
  /** Arrangements before this one, the latest last, and those undone, the next first. */
  readonly past: readonly Arrangement[];
  readonly future: readonly Arrangement[];
}

export type PageEdit =
  | { readonly type: 'toggle'; readonly position: number }
  | { readonly type: 'extend'; readonly position: number }
  | { readonly type: 'select'; readonly which: 'all' | 'none' }
  | { readonly type: 'ranges'; readonly text: string }
  | {
      readonly type: 'rotate';
      /** Positions, or every page. */
      readonly pages: readonly number[] | 'all';
      readonly turn: 90 | -90;
      /** A page is called by its place, where its number in the file is seen nowhere. */
      readonly byPlace?: true;
    }
  | { readonly type: 'move'; readonly from: number; readonly to: number }
  /** Moves the chosen pages, in their order, so that the first of them is at "to". */
  | { readonly type: 'move-chosen'; readonly to: number }
  /**
   * Moves these pages, by their numbers, together and in their order, into the gap before the page at "gap". They are
   * called by their places.
   */
  | { readonly type: 'place'; readonly pages: readonly number[]; readonly gap: number }
  /** Marks pages to be left out, or brings them back if all of them are marked. */
  | {
      readonly type: 'remove';
      readonly positions: readonly number[];
      /** They leave the list instead, and only undo brings them back. */
      readonly leaves?: true;
    }
  /** Puts pages from elsewhere before the page at this position. */
  | { readonly type: 'insert'; readonly at: number; readonly shapes: readonly PageShape[] }
  /** Puts copies of the pages at these positions after the last of them. */
  | { readonly type: 'duplicate'; readonly positions: readonly number[] }
  | { readonly type: 'parts'; readonly edit: PartEdit }
  | { readonly type: 'undo' }
  | { readonly type: 'redo' }
  /** The pages in the order of the file, turned and kept as they were. */
  | { readonly type: 'reset' };

/** Beside which page something goes, by its number in the document. */
export interface PagePlace {
  readonly page: number;
  readonly side: 'before' | 'after';
}

/** What changed, to be said to people who cannot see it. Pages are counted from 1. */
export type PageNotice =
  | {
      readonly type: 'chosen';
      readonly page: number;
      readonly isChosen: boolean;
      readonly count: number;
    }
  | { readonly type: 'chosen-many'; readonly count: number }
  | { readonly type: 'rotated'; readonly page: number; readonly rotation: Rotation }
  | { readonly type: 'rotated-many'; readonly count: number }
  | {
      readonly type: 'moved';
      readonly page: number;
      readonly position: number;
      readonly total: number;
    }
  | { readonly type: 'moved-many'; readonly count: number; readonly position: number }
  | {
      readonly type: 'removed';
      readonly count: number;
      readonly isRemoved: boolean;
      /** The only one, where it stays in the list. */
      readonly page?: number;
    }
  | { readonly type: 'last-page' }
  /** Parts are counted from 1. "moved" counts pages taken from other parts. */
  | {
      readonly type: 'part-page';
      readonly page: number;
      readonly part: number;
      readonly isAdded: boolean;
      readonly moved?: number;
    }
  | {
      readonly type: 'part-pages';
      readonly part: number;
      readonly count: number;
      readonly moved: number;
    }
  | { readonly type: 'part-new'; readonly part: number; readonly moved: number }
  | { readonly type: 'part-active'; readonly part: number }
  | { readonly type: 'part-deleted'; readonly part: number }
  | { readonly type: 'part-placed'; readonly part: number; readonly position: number }
  | { readonly type: 'parts-made'; readonly count: number }
  | { readonly type: 'parts-cleared' }
  | { readonly type: 'cuts-removed' }
  | { readonly type: 'undone' }
  | { readonly type: 'redone' }
  | { readonly type: 'reset' };

export function initialPages(
  shapes: readonly PageShape[],
  chapters: readonly number[] = [],
): PagesState {
  return {
    items: shapes.map((_, page) => ({ page, rotation: 0 })),
    shapes,
    own: shapes.length,
    copies: new Map(),
    chapters,
    selected: new Set(),
    rangeText: '',
    rangeError: undefined,
    anchor: undefined,
    plan: startPlan(shapes.length),
    past: [],
    future: [],
  };
}

/** The page whose content this one has: itself, unless it is a copy. */
export const originOf = ({ copies }: Pick<PagesState, 'copies'>, page: number): number =>
  copies.get(page) ?? page;

/** The copies that "duplicate" makes of pages at these positions: by the number of each page, that of its copy. */
export function copiesMadeOf(
  { items, shapes }: Pick<PagesState, 'items' | 'shapes'>,
  positions: readonly number[],
): ReadonlyMap<number, number> {
  const wanted = new Set(positions);
  const originals = items.filter((_, position) => wanted.has(position));
  return new Map(originals.map(({ page }, index) => [page, shapes.length + index]));
}

/** Steps that can be undone, at most. */
const MAX_STEPS = 200;

interface Edited {
  readonly state: PagesState;
  readonly notice: PageNotice | undefined;
}

export function editPages(state: PagesState, edit: PageEdit): Edited {
  if (edit.type === 'undo' || edit.type === 'redo') return travel(state, edit.type);
  const { state: next, notice } = editOnce(state, edit);
  return { state: remember(state, next), notice };
}

/** A change of the arrangement becomes a step that can be undone, and nothing can be redone. */
function remember(before: PagesState, after: PagesState): PagesState {
  // Which part is active is where the next pages go, not a change to undo.
  if (after.items === before.items && sameParts(after.plan, before.plan)) return after;
  // A number is typed digit by digit, and a size is worked out later. That is one step, not many.
  const isSameStep =
    before.plan.isAsMade && after.plan.isAsMade && before.plan.way === after.plan.way;
  if (isSameStep) return { ...after, future: [] };
  const past = [...before.past, { items: before.items, plan: before.plan }].slice(-MAX_STEPS);
  return { ...after, past, future: [] };
}

const sameParts = (one: SplitPlan, other: SplitPlan) =>
  one.way === other.way &&
  one.every === other.every &&
  one.limit === other.limit &&
  one.out === other.out &&
  one.isWaiting === other.isWaiting &&
  one.parts.length === other.parts.length &&
  one.parts.every((part, index) => part === other.parts[index]);

function travel(state: PagesState, way: 'undo' | 'redo'): Edited {
  const present = { items: state.items, plan: state.plan };
  if (way === 'undo') {
    const previous = state.past.at(-1);
    if (previous === undefined) return { state, notice: undefined };
    return {
      state: {
        ...state,
        ...previous,
        past: state.past.slice(0, -1),
        future: [present, ...state.future],
      },
      notice: { type: 'undone' },
    };
  }
  const [next, ...future] = state.future;
  if (next === undefined) return { state, notice: undefined };
  return {
    state: { ...state, ...next, past: [...state.past, present], future },
    notice: { type: 'redone' },
  };
}

function editOnce(state: PagesState, edit: Exclude<PageEdit, { type: 'undo' | 'redo' }>): Edited {
  const { items } = state;
  switch (edit.type) {
    case 'toggle': {
      const item = items[edit.position];
      if (item === undefined) return { state, notice: undefined };
      const selected = new Set(state.selected);
      const isChosen = !selected.delete(item.page);
      if (isChosen) selected.add(item.page);
      return {
        state: { ...choose(state, selected), anchor: edit.position },
        notice: { type: 'chosen', page: item.page + 1, isChosen, count: selected.size },
      };
    }
    case 'extend': {
      if (items[edit.position] === undefined) return { state, notice: undefined };
      const from = state.anchor ?? 0;
      const [first, last] = from < edit.position ? [from, edit.position] : [edit.position, from];
      const selected = new Set(state.selected);
      for (const { page } of items.slice(first, last + 1)) selected.add(page);
      return {
        state: { ...choose(state, selected), anchor: from },
        notice: { type: 'chosen-many', count: selected.size },
      };
    }
    case 'select': {
      const pages = items.map(({ page }) => page);
      const which = {
        all: () => pages,
        none: () => [],
      }[edit.which]();
      const selected = new Set(which);
      return {
        state: choose(state, selected),
        notice: { type: 'chosen-many', count: selected.size },
      };
    }
    case 'ranges': {
      const result = parseRanges(edit.text, items.length);
      if (result.ok) {
        const selected = new Set(pagesIn(result.ranges));
        return {
          state: { ...state, selected, rangeText: edit.text, rangeError: undefined },
          notice: undefined,
        };
      }
      if (result.error === 'empty') {
        return {
          state: { ...state, selected: new Set(), rangeText: edit.text, rangeError: undefined },
          notice: undefined,
        };
      }
      const { error, part } = result;
      return {
        state: { ...state, rangeText: edit.text, rangeError: { error, part } },
        notice: undefined,
      };
    }
    case 'rotate': {
      const positions = edit.pages === 'all' ? items.map((_, index) => index) : edit.pages;
      const turning = new Set(positions.filter((position) => items[position] !== undefined));
      if (turning.size === 0) return { state, notice: undefined };
      const turned = items.map((item, position) =>
        turning.has(position) ? { ...item, rotation: turn(item.rotation, edit.turn) } : item,
      );
      const [only] = turning;
      const single = turning.size === 1 && only !== undefined ? turned[only] : undefined;
      return {
        state: { ...state, items: turned },
        notice:
          single === undefined
            ? { type: 'rotated-many', count: turning.size }
            : {
                type: 'rotated',
                page: (edit.byPlace === true ? (only ?? 0) : single.page) + 1,
                rotation: single.rotation,
              },
      };
    }
    case 'move': {
      const { from, to } = edit;
      const item = items[from];
      if (item === undefined || items[to] === undefined || from === to)
        return { state, notice: undefined };
      const moved = items.filter((_, position) => position !== from);
      moved.splice(to, 0, { ...item, moved: true });
      return {
        state: { ...state, items: moved, anchor: to },
        notice: { type: 'moved', page: item.page + 1, position: to + 1, total: items.length },
      };
    }
    case 'move-chosen': {
      const moving = items.filter(({ page }) => state.selected.has(page));
      if (moving.length === 0) return { state, notice: undefined };
      const staying = items.filter(({ page }) => !state.selected.has(page));
      const at = Math.min(Math.max(edit.to, 0), staying.length);
      staying.splice(at, 0, ...moving.map((item) => ({ ...item, moved: true }) as const));
      return {
        state: { ...state, items: staying, anchor: at },
        notice: { type: 'moved-many', count: moving.length, position: at + 1 },
      };
    }
    case 'place': {
      const moving = new Set(edit.pages);
      const isMoving = ({ page }: PageItem) => moving.has(page);
      const taken = items.filter(isMoving);
      const at = items.slice(0, Math.max(edit.gap, 0)).filter((item) => !isMoving(item)).length;
      const placed = items
        .filter((item) => !isMoving(item))
        .toSpliced(at, 0, ...taken.map((item) => ({ ...item, moved: true }) as const));
      if (placed.every(({ page }, position) => page === items[position]?.page))
        return { state, notice: undefined };
      const from = items.findIndex(isMoving);
      return {
        state: { ...state, items: placed },
        notice:
          taken.length === 1
            ? { type: 'moved', page: from + 1, position: at + 1, total: items.length }
            : { type: 'moved-many', count: taken.length, position: at + 1 },
      };
    }
    case 'remove': {
      const marking = new Set(edit.positions.filter((position) => items[position] !== undefined));
      if (marking.size === 0) return { state, notice: undefined };
      // Deleting pages that are all marked brings them back.
      const isRemoved = ![...marking].every((position) => items[position]?.removed === true);
      const marked =
        edit.leaves === true
          ? items.filter((_, position) => !marking.has(position))
          : items.map((item, position) =>
              marking.has(position) ? { ...item, removed: isRemoved } : item,
            );
      if (marked.every(({ removed }) => removed === true)) {
        return { state, notice: { type: 'last-page' } };
      }
      const [only] = marking;
      const page = only === undefined ? undefined : items[only]?.page;
      const isNamed = marking.size === 1 && page !== undefined && edit.leaves !== true;
      return {
        state: { ...state, items: marked },
        notice: {
          ...{ type: 'removed', count: marking.size, isRemoved },
          ...(isNamed ? { page: page + 1 } : {}),
        },
      };
    }
    case 'insert': {
      const { shapes } = state;
      if (edit.shapes.length === 0) return { state, notice: undefined };
      const inserted = [...items];
      inserted.splice(
        Math.max(edit.at, 0),
        0,
        // Numbers are never given out twice, so that redo finds the same pages.
        ...edit.shapes.map((_, index) => ({ page: shapes.length + index, rotation: 0 }) as const),
      );
      // The editor says itself what became of them.
      return {
        state: { ...state, items: inserted, shapes: [...shapes, ...edit.shapes] },
        notice: undefined,
      };
    }
    case 'duplicate': {
      const { shapes } = state;
      const copied = new Set(edit.positions);
      const numbers = copiesMadeOf(state, edit.positions);
      const originals = items.filter(({ page }) => numbers.has(page));
      if (originals.length === 0) return { state, notice: undefined };
      const at = items.findLastIndex((_, position) => copied.has(position)) + 1;
      const made = originals.map(({ page, rotation }) => ({
        item: { page: numbers.get(page) ?? page, rotation },
        shape: shapes[page] ?? { width: 1, height: 1 },
        origin: originOf(state, page),
      }));
      return {
        state: {
          ...state,
          items: items.toSpliced(at, 0, ...made.map(({ item }) => item)),
          shapes: [...shapes, ...made.map(({ shape }) => shape)],
          copies: new Map([
            ...state.copies,
            ...made.map(({ item, origin }) => [item.page, origin] as const),
          ]),
        },
        // As with pages from elsewhere.
        notice: undefined,
      };
    }
    case 'reset':
      return {
        state: {
          ...state,
          items: Array.from({ length: state.own }, (_, page) => ({ page, rotation: 0 })),
        },
        notice: { type: 'reset' },
      };
    case 'parts':
      return editPlan(state, edit.edit);
  }
}

function editPlan(state: PagesState, edit: PartEdit): Edited {
  const context = { count: state.items.length, chapters: state.chapters };
  const { plan, moved } = editParts(state.plan, edit, context);
  if (plan === state.plan) return { state, notice: undefined };
  const next = { ...state, plan };
  const part = plan.active + 1;
  const partOf = (page: number | undefined) => {
    const index = plan.parts.findIndex((pages) => page !== undefined && pages.includes(page));
    return index < 0 ? part : index + 1;
  };
  switch (edit.type) {
    case 'toggle': {
      const isAdded = plan.parts[plan.active]?.includes(edit.page) === true;
      const notice = { type: 'part-page', page: edit.page + 1, part, isAdded } as const;
      return {
        state: next,
        notice: moved.length > 0 ? { ...notice, moved: moved.length } : notice,
      };
    }
    case 'add-run':
      return {
        state: next,
        notice: {
          type: 'part-pages',
          part,
          count: Math.abs(edit.to - edit.from) + 1,
          moved: moved.length,
        },
      };
    case 'set-pages':
      return {
        state: next,
        notice: {
          type: 'part-pages',
          part: partOf(edit.pages[0]),
          count: new Set(edit.pages).size,
          moved: moved.length,
        },
      };
    case 'new-part':
      return { state: next, notice: { type: 'part-new', part, moved: moved.length } };
    case 'activate':
      return { state: next, notice: { type: 'part-active', part } };
    case 'delete-part':
      return { state: next, notice: { type: 'part-deleted', part: edit.part + 1 } };
    case 'move-part':
      return {
        state: next,
        notice: { type: 'part-placed', part: edit.from + 1, position: edit.to + 1 },
      };
    case 'way':
    case 'cut':
    case 'leave-out':
    case 'every':
    case 'limit':
    case 'sized':
      return { state: next, notice: filesMade(plan) };
    case 'rest':
      return {
        state: next,
        notice: { type: 'part-pages', part, count: plan.parts.at(-1)?.length ?? 0, moved: 0 },
      };
    case 'clear':
      return {
        state: next,
        notice: { type: plan.way === 'pick' ? 'parts-cleared' : 'cuts-removed' },
      };
  }
}

function filesMade(plan: SplitPlan): PageNotice | undefined {
  if (plan.isWaiting) return undefined;
  const count = outputParts(plan).length;
  if (plan.way !== 'pick' && plan.parts.length === 1) return { type: 'cuts-removed' };
  return count === 0 ? undefined : { type: 'parts-made', count };
}

/** The pages the result will have, in order. */
export function keptPages(state: PagesState, choice: PageChoice): readonly PageItem[] {
  if (choice === 'act') return state.items.filter(({ removed }) => removed !== true);
  if (choice === 'parts') return state.items;
  if (choice === 'some' && state.selected.size === 0) return state.items;
  const isKept = choice !== 'remove';
  return state.items.filter(({ page }) => state.selected.has(page) === isKept);
}

function choose(state: PagesState, selected: ReadonlySet<number>): PagesState {
  return { ...state, selected, rangeText: formatRanges(selected), rangeError: undefined };
}

function turn(rotation: Rotation, by: 90 | -90): Rotation {
  return ((rotation + by + 360) % 360) as Rotation;
}
