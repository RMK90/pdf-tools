import { describe, expect, test } from 'vitest';
import {
  editPages,
  initialPages,
  keptPages,
  originOf,
  type PageEdit,
  type PagesState,
} from './pages.ts';

const sizes = (count: number) => Array.from({ length: count }, () => ({ width: 1, height: 1 }));
const start = (count = 6) => initialPages(sizes(count));
const chosen = (state: PagesState) => [...state.selected].sort((a, b) => a - b);
const order = (state: PagesState) => state.items.map(({ page }) => page);
const apply = (state: PagesState, ...edits: Parameters<typeof editPages>[1][]) =>
  edits.reduce((current, edit) => editPages(current, edit).state, state);

describe('choosing pages', () => {
  test('a page is chosen and unchosen in turn, and the field follows', () => {
    const once = editPages(start(), { type: 'toggle', position: 2 });
    expect(chosen(once.state)).toEqual([2]);
    expect(once.state.rangeText).toBe('3');
    expect(once.notice).toEqual({ type: 'chosen', page: 3, isChosen: true, count: 1 });
    const twice = editPages(once.state, { type: 'toggle', position: 2 });
    expect(chosen(twice.state)).toEqual([]);
    expect(twice.notice).toEqual({ type: 'chosen', page: 3, isChosen: false, count: 0 });
  });

  test('shift chooses everything from the last page chosen', () => {
    const state = apply(start(), { type: 'toggle', position: 1 }, { type: 'extend', position: 4 });
    expect(chosen(state)).toEqual([1, 2, 3, 4]);
    expect(state.rangeText).toBe('2-5');
    // Backwards too, and from the first page when nothing was chosen yet.
    expect(chosen(apply(start(), { type: 'extend', position: 2 }))).toEqual([0, 1, 2]);
  });

  test.each([
    ['all', [0, 1, 2, 3, 4, 5]],
    ['none', []],
  ] as const)('%s', (which, expected) => {
    const state = editPages(apply(start(), { type: 'toggle', position: 1 }), {
      type: 'select',
      which,
    });
    expect(chosen(state.state)).toEqual(expected);
    expect(state.notice).toEqual({ type: 'chosen-many', count: expected.length });
  });

  test('typed ranges choose their pages, and are kept as typed', () => {
    const { state, notice } = editPages(start(), { type: 'ranges', text: '٥-, 1' });
    expect(chosen(state)).toEqual([0, 4, 5]);
    expect(state.rangeText).toBe('٥-, 1');
    expect(state.rangeError).toBeUndefined();
    expect(notice).toBeUndefined();
  });

  test('a wrong range says why, and leaves the choice as it was', () => {
    const before = apply(start(), { type: 'toggle', position: 0 });
    const { state } = editPages(before, { type: 'ranges', text: '1, 9' });
    expect(chosen(state)).toEqual([0]);
    expect(state.rangeError).toEqual({ error: 'out-of-range', part: '9' });
    // Emptying the field chooses nothing, and is not a mistake.
    const empty = editPages(state, { type: 'ranges', text: ' ' }).state;
    expect([chosen(empty), empty.rangeError]).toEqual([[], undefined]);
  });

  test('pages are known by their number, wherever they are moved', () => {
    const state = apply(start(), { type: 'move', from: 0, to: 5 }, { type: 'toggle', position: 5 });
    expect(order(state)).toEqual([1, 2, 3, 4, 5, 0]);
    expect(state.rangeText).toBe('1');
  });
});

describe('turning pages', () => {
  test('one page turns a quarter at a time, either way', () => {
    const right = editPages(start(), { type: 'rotate', pages: [1], turn: 90 });
    expect(right.state.items[1]?.rotation).toBe(90);
    expect(right.notice).toEqual({ type: 'rotated', page: 2, rotation: 90 });
    const left = apply(start(), { type: 'rotate', pages: [1], turn: -90 });
    expect(left.items[1]?.rotation).toBe(270);
    expect(apply(left, { type: 'rotate', pages: [1], turn: 90 }).items[1]?.rotation).toBe(0);
  });

  test('several pages turn together', () => {
    const { state, notice } = editPages(start(3), { type: 'rotate', pages: 'all', turn: 90 });
    expect(state.items.map(({ rotation }) => rotation)).toEqual([90, 90, 90]);
    expect(notice).toEqual({ type: 'rotated-many', count: 3 });
  });
});

describe('moving pages', () => {
  test('a page moves to a new place', () => {
    const { state, notice } = editPages(start(4), { type: 'move', from: 3, to: 0 });
    expect(order(state)).toEqual([3, 0, 1, 2]);
    expect(notice).toEqual({ type: 'moved', page: 4, position: 1, total: 4 });
  });

  test('a move outside the list does nothing', () => {
    const { state, notice } = editPages(start(4), { type: 'move', from: 0, to: 4 });
    expect([order(state), notice]).toEqual([[0, 1, 2, 3], undefined]);
  });

  test('the chosen pages move together to a position, in their order', () => {
    const chosenPages = apply(
      start(6),
      { type: 'toggle', position: 4 },
      { type: 'toggle', position: 1 },
    );
    const { state, notice } = editPages(chosenPages, { type: 'move-chosen', to: 0 });
    expect(order(state)).toEqual([1, 4, 0, 2, 3, 5]);
    expect(notice).toEqual({ type: 'moved-many', count: 2, position: 1 });
    // To the end: the position is that of the first of them.
    const end = editPages(chosenPages, { type: 'move-chosen', to: 5 });
    expect(order(end.state)).toEqual([0, 2, 3, 5, 1, 4]);
    expect(end.notice).toEqual({ type: 'moved-many', count: 2, position: 5 });
  });
});

test('what is kept depends on what choosing means', () => {
  const state = apply(start(4), { type: 'move', from: 3, to: 0 }, { type: 'toggle', position: 2 });
  // Order is now 3, 0, 1, 2 and page 1 is chosen.
  expect(keptPages(state, 'keep').map(({ page }) => page)).toEqual([1]);
  expect(keptPages(state, 'remove').map(({ page }) => page)).toEqual([3, 0, 2]);
  expect(keptPages(state, 'act').map(({ page }) => page)).toEqual([3, 0, 1, 2]);
});

/** Pages are picked for each file. */
const picking = () => apply(start(), { type: 'parts', edit: { type: 'way', way: 'pick' } });

describe('building the parts of a split', () => {
  const parts = (state: PagesState) => state.plan.parts;

  test('pages go into the active part, and each change is told', () => {
    const first = editPages(picking(), { type: 'parts', edit: { type: 'toggle', page: 1 } });
    expect(parts(first.state)).toEqual([[1]]);
    expect(first.notice).toEqual({ type: 'part-page', page: 2, part: 1, isAdded: true });
    const second = editPages(first.state, {
      type: 'parts',
      edit: { type: 'new-part', page: 1 },
    });
    expect(parts(second.state)).toEqual([[1]]);
    expect(second.notice).toEqual({ type: 'part-new', part: 1, moved: 1 });
  });

  test('a page typed into another part moves there, and the move is told', () => {
    const state = apply(
      picking(),
      { type: 'parts', edit: { type: 'add-run', from: 0, to: 2 } },
      { type: 'parts', edit: { type: 'new-part' } },
    );
    const typed = editPages(state, {
      type: 'parts',
      edit: { type: 'set-pages', part: 1, pages: [2, 3] },
    });
    expect(parts(typed.state)).toEqual([
      [0, 1],
      [2, 3],
    ]);
    expect(typed.notice).toEqual({ type: 'part-pages', part: 2, count: 2, moved: 1 });
  });

  test('each way says how many files it makes, and one without a cut says that', () => {
    const { state, notice } = editPages(start(), {
      type: 'parts',
      edit: { type: 'way', way: 'every' },
    });
    expect(parts(state)).toHaveLength(3);
    expect(notice).toEqual({ type: 'parts-made', count: 3 });
    const cleared = editPages(state, { type: 'parts', edit: { type: 'clear' } });
    expect(cleared.notice).toEqual({ type: 'cuts-removed' });
  });
});

describe('undo and redo', () => {
  test('a number typed digit by digit is one step, and a cut by hand another', () => {
    const state = apply(
      start(),
      { type: 'parts', edit: { type: 'way', way: 'every' } },
      { type: 'parts', edit: { type: 'every', every: 1 } },
      { type: 'parts', edit: { type: 'every', every: 3 } },
      { type: 'parts', edit: { type: 'cut', after: 0 } },
    );
    expect(state.plan.parts).toHaveLength(3);
    const once = apply(state, { type: 'undo' });
    expect(once.plan.parts).toHaveLength(2);
    expect(once.plan.every).toBe(3);
    const twice = apply(once, { type: 'undo' });
    expect(twice.plan.way).toBe('cuts');
    expect(twice.plan.parts).toHaveLength(1);
  });

  test('go back and forth over parts, turns, moves and deletions alike', () => {
    const edited = apply(
      picking(),
      { type: 'parts', edit: { type: 'toggle', page: 0 } },
      { type: 'rotate', pages: [1], turn: 90 },
      { type: 'move', from: 0, to: 2 },
      { type: 'remove', positions: [0] },
    );
    expect(order(edited)).toEqual([1, 2, 0, 3, 4, 5]);
    const once = editPages(edited, { type: 'undo' });
    expect(once.notice).toEqual({ type: 'undone' });
    expect(once.state.items[0]?.removed).toBeFalsy();
    const all = apply(
      edited,
      { type: 'undo' },
      { type: 'undo' },
      { type: 'undo' },
      { type: 'undo' },
    );
    expect(order(all)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(all.items[1]?.rotation).toBe(0);
    expect(all.plan.parts).toEqual([[]]);
    const again = apply(all, { type: 'redo' }, { type: 'redo' });
    expect(again.plan.parts).toEqual([[0]]);
    expect(again.items[1]?.rotation).toBe(90);
    expect(editPages(again, { type: 'redo' }).notice).toEqual({ type: 'redone' });
  });

  test('making a part active is not a step to undo', () => {
    const state = apply(
      picking(),
      { type: 'parts', edit: { type: 'toggle', page: 0 } },
      { type: 'parts', edit: { type: 'new-part', page: 1 } },
      { type: 'parts', edit: { type: 'activate', part: 0 } },
    );
    expect(state.plan.active).toBe(0);
    expect(apply(state, { type: 'undo' }).plan.parts).toEqual([[0]]);
  });

  test('choosing pages is not a step to undo', () => {
    const state = apply(start(), { type: 'toggle', position: 1 });
    expect(editPages(state, { type: 'undo' }).state).toBe(state);
  });

  test('resetting puts back the order of the file, as one step that can be undone', () => {
    const edited = apply(
      start(),
      { type: 'move', from: 0, to: 5 },
      { type: 'rotate', pages: 'all', turn: 90 },
    );
    const reset = apply(edited, { type: 'reset' });
    expect(order(reset)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(reset.items.every(({ rotation }) => rotation === 0)).toBe(true);
    expect(order(apply(reset, { type: 'undo' }))).toEqual(order(edited));
  });
});

describe('deleting pages while reordering', () => {
  test('marks pages, and never the last one left', () => {
    const marked = apply(start(3), { type: 'remove', positions: [0, 1] });
    expect(marked.items.map(({ removed }) => removed === true)).toEqual([true, true, false]);
    const last = editPages(marked, { type: 'remove', positions: [2] });
    expect(last.state).toBe(marked);
    expect(last.notice).toEqual({ type: 'last-page' });
    expect(keptPages(marked, 'act').map(({ page }) => page)).toEqual([2]);
  });

  test('one page is named, and of several the number is said', () => {
    const moved = apply(start(4), { type: 'move', from: 3, to: 0 });
    const noticeOf = (...positions: number[]) =>
      editPages(moved, { type: 'remove', positions }).notice;
    expect(noticeOf(0)).toEqual({ type: 'removed', count: 1, isRemoved: true, page: 4 });
    expect(noticeOf(0, 1)).toEqual({ type: 'removed', count: 2, isRemoved: true });
  });

  test('a marked page is brought back by deleting it again', () => {
    const back = apply(
      start(3),
      { type: 'remove', positions: [1] },
      { type: 'remove', positions: [1] },
    );
    expect(back.items[1]?.removed).toBeFalsy();
  });

  test('in the editor a deleted page leaves the list, and only undo brings it back', () => {
    const drop = (...positions: number[]): PageEdit => ({
      type: 'remove',
      positions,
      leaves: true,
    });
    const { state, notice } = editPages(start(3), drop(1));
    expect(order(state)).toEqual([0, 2]);
    expect(notice).toEqual({ type: 'removed', count: 1, isRemoved: true });
    expect(keptPages(state, 'act').map(({ page }) => page)).toEqual([0, 2]);
    expect(order(apply(state, { type: 'undo' }))).toEqual([0, 1, 2]);
    const last = editPages(apply(state, drop(0)), drop(0));
    expect(order(last.state)).toEqual([2]);
    expect(last.notice).toEqual({ type: 'last-page' });
  });
});

describe('pages from elsewhere', () => {
  const two = [
    { width: 3, height: 4 },
    { width: 4, height: 3 },
  ];
  const insert = (at: number, shapes = two): PageEdit => ({ type: 'insert', at, shapes });

  test('they go where they are wanted, with numbers that go on after the last one', () => {
    const state = apply(start(3), insert(1));
    expect(order(state)).toEqual([0, 3, 4, 1, 2]);
    expect(state.shapes[4]).toEqual({ width: 4, height: 3 });
    expect(state.own).toBe(3);
    // The next ones go on from there, also when the first are gone.
    expect(order(apply(state, { type: 'undo' }, insert(3)))).toEqual([0, 1, 2, 5, 6]);
  });

  test('undo takes them away and redo brings them back, with the same numbers and shapes', () => {
    const added = apply(start(3), insert(3), { type: 'move', from: 4, to: 0 });
    expect(order(added)).toEqual([4, 0, 1, 2, 3]);
    const before = apply(added, { type: 'undo' }, { type: 'undo' });
    expect(order(before)).toEqual([0, 1, 2]);
    const again = apply(before, { type: 'redo' });
    expect([order(again), again.shapes[3]]).toEqual([[0, 1, 2, 3, 4], two[0]]);
  });

  test('a place outside is the nearest one, and nothing at all is no step', () => {
    expect(order(apply(start(2), insert(9)))).toEqual([0, 1, 2, 3]);
    expect(order(apply(start(2), insert(-1)))).toEqual([2, 3, 0, 1]);
    expect(apply(start(2), insert(0, [])).past).toEqual([]);
  });

  test('the order of the file has none of them', () => {
    expect(order(apply(start(2), insert(0), { type: 'reset' }))).toEqual([0, 1]);
  });
});

describe('putting pages into a gap', () => {
  const place = (gap: number, ...pages: number[]): PageEdit => ({ type: 'place', pages, gap });

  test('they land there together, in the order in which they stood', () => {
    const { state, notice } = editPages(start(6), place(5, 3, 0, 1));
    expect(order(state)).toEqual([2, 4, 0, 1, 3, 5]);
    expect(notice).toEqual({ type: 'moved-many', count: 3, position: 3 });
    expect(order(apply(start(4), place(0, 2)))).toEqual([2, 0, 1, 3]);
    expect(order(apply(start(4), place(4, 0)))).toEqual([1, 2, 3, 0]);
  });

  test('one page is called by the place that it had', () => {
    const before = apply(start(4), place(0, 3));
    expect(editPages(before, place(4, 0)).notice).toEqual({
      ...{ type: 'moved', page: 2, position: 4, total: 4 },
    });
  });

  test('where nothing moves there is no step', () => {
    for (const edit of [place(1, 1), place(2, 1), place(3, 1, 2), place(1, 1, 2), place(2, 9)])
      expect(apply(start(4), edit).past).toEqual([]);
    // Pages that stood apart come together.
    expect(order(apply(start(4), place(1, 0, 2)))).toEqual([0, 2, 1, 3]);
  });

  test('a page that is turned is called by its place too, where that is asked for', () => {
    const before = apply(start(4), place(0, 3));
    const turn = { type: 'rotate', pages: [0], turn: 90 } as const;
    expect(editPages(before, { ...turn, byPlace: true }).notice).toMatchObject({ page: 1 });
    expect(editPages(before, turn).notice).toMatchObject({ page: 4 });
  });
});

describe('copies of pages', () => {
  const duplicate = (...positions: number[]): PageEdit => ({ type: 'duplicate', positions });

  test('they stand together after the last of their pages, in order, turned as those are', () => {
    const turned = apply(start(4), { type: 'rotate', pages: [2], turn: 90 });
    const { state } = editPages(turned, duplicate(2, 0));
    expect(order(state)).toEqual([0, 1, 2, 4, 5, 3]);
    expect(state.items[4]).toEqual({ page: 5, rotation: 90 });
    expect(state.shapes[5]).toEqual(state.shapes[2]);
    expect([4, 5, 3].map((page) => originOf(state, page))).toEqual([0, 2, 3]);
    expect(state.own).toBe(4);
  });

  test('a copy of a copy is one of the page that is in a file', () => {
    const state = apply(start(2), duplicate(0), duplicate(1));
    expect(order(state)).toEqual([0, 2, 3, 1]);
    expect(originOf(state, 3)).toBe(0);
  });

  test('one undo takes them all away, and a number is never given out twice', () => {
    const state = apply(start(2), duplicate(0, 1), { type: 'undo' });
    expect(order(state)).toEqual([0, 1]);
    expect(order(apply(state, { type: 'redo' }))).toEqual([0, 1, 2, 3]);
    expect(order(apply(state, duplicate(0)))).toEqual([0, 4, 1]);
  });

  test('without a page there is no step', () => {
    expect(apply(start(2), duplicate()).past).toEqual([]);
    expect(apply(start(2), duplicate(7)).past).toEqual([]);
  });
});
