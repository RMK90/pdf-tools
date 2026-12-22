import { formatRanges, pagesIn, parseRanges, type RangeError } from './ranges.ts';

export type Rotation = 0 | 90 | 180 | 270;

/** A page of the document, where it is now. "page" is its number in the document, from 0. */
export interface PageItem {
  readonly page: number;
  /** Added to the rotation the page has in the file. */
  readonly rotation: Rotation;
}

/** As the page appears in the file, before any turn added here. */
export interface PageShape {
  readonly width: number;
  readonly height: number;
}

/** What choosing a page means in a tool: keep it, take it out, or let the buttons act on it. */
export type PageChoice = 'keep' | 'remove' | 'act';

export interface PagesState {
  /** In their present order. */
  readonly items: readonly PageItem[];
  /** By number in the document, from 0. */
  readonly shapes: readonly PageShape[];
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
}

export type PageEdit =
  | { readonly type: 'toggle'; readonly position: number }
  | { readonly type: 'extend'; readonly position: number }
  | { readonly type: 'select'; readonly which: 'all' | 'none' | 'odd' | 'even' | 'invert' }
  | { readonly type: 'ranges'; readonly text: string }
  | {
      readonly type: 'rotate';
      /** Positions, or every page. */
      readonly pages: readonly number[] | 'all';
      readonly turn: 90 | -90;
    }
  | { readonly type: 'move'; readonly from: number; readonly to: number }
  /** Moves the chosen pages, in their order, so that the first of them is at "to". */
  | { readonly type: 'move-chosen'; readonly to: number };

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
  | { readonly type: 'moved-many'; readonly count: number; readonly position: number };

export function initialPages(
  shapes: readonly PageShape[],
  chapters: readonly number[] = [],
): PagesState {
  return {
    items: shapes.map((_, page) => ({ page, rotation: 0 })),
    shapes,
    chapters,
    selected: new Set(),
    rangeText: '',
    rangeError: undefined,
    anchor: undefined,
  };
}

interface Edited {
  readonly state: PagesState;
  readonly notice: PageNotice | undefined;
}

export function editPages(state: PagesState, edit: PageEdit): Edited {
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
        odd: () => pages.filter((page) => page % 2 === 0),
        even: () => pages.filter((page) => page % 2 === 1),
        invert: () => pages.filter((page) => !state.selected.has(page)),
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
            : { type: 'rotated', page: single.page + 1, rotation: single.rotation },
      };
    }
    case 'move': {
      const { from, to } = edit;
      const item = items[from];
      if (item === undefined || items[to] === undefined || from === to)
        return { state, notice: undefined };
      const moved = items.filter((_, position) => position !== from);
      moved.splice(to, 0, item);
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
      staying.splice(at, 0, ...moving);
      return {
        state: { ...state, items: staying, anchor: at },
        notice: { type: 'moved-many', count: moving.length, position: at + 1 },
      };
    }
  }
}

/** The pages the result will have, in order. */
export function keptPages(state: PagesState, choice: PageChoice): readonly PageItem[] {
  if (choice === 'act') return state.items;
  const isKept = choice === 'keep';
  return state.items.filter(({ page }) => state.selected.has(page) === isKept);
}

function choose(state: PagesState, selected: ReadonlySet<number>): PagesState {
  return { ...state, selected, rangeText: formatRanges(selected), rangeError: undefined };
}

function turn(rotation: Rotation, by: 90 | -90): Rotation {
  return ((rotation + by + 360) % 360) as Rotation;
}
