import { describe, expect, test } from 'vitest';
import {
  editParts,
  emptyPlan,
  outputParts,
  unassigned,
  type PartEdit,
  type SplitPlan,
} from './split-parts.ts';

/** A file of ten pages, with top-level bookmarks on pages 3 and 7 (counted from 0). */
const context = { count: 10, chapters: [3, 7] };
const apply = (plan: SplitPlan, ...edits: PartEdit[]) =>
  edits.reduce((current, edit) => editParts(current, edit, context).plan, plan);
const plan = (parts: number[][], active = parts.length - 1): SplitPlan => ({ parts, active });

describe('building parts by choosing pages', () => {
  test('a page goes into the active part, and out again', () => {
    const one = apply(emptyPlan(), { type: 'toggle', page: 2 }, { type: 'toggle', page: 0 });
    expect(one).toEqual(plan([[0, 2]]));
    expect(apply(one, { type: 'toggle', page: 2 })).toEqual(plan([[0]]));
  });

  test('neighbouring pages in two parts stay two parts', () => {
    const two = apply(
      emptyPlan(),
      { type: 'add-run', from: 0, to: 2 },
      { type: 'new-part' },
      { type: 'add-run', from: 3, to: 5 },
    );
    expect(outputParts(two)).toEqual([
      [0, 1, 2],
      [3, 4, 5],
    ]);
  });

  test('a run goes into the active part, from either end', () => {
    expect(apply(emptyPlan(), { type: 'add-run', from: 5, to: 3 })).toEqual(plan([[3, 4, 5]]));
  });

  test('a page of another part moves to the active one, and the move is told', () => {
    const start = plan([[0, 1], [5]]);
    const { plan: next, moved } = editParts(start, { type: 'toggle', page: 1 }, context);
    expect(next).toEqual(plan([[0], [1, 5]]));
    expect(moved).toEqual([{ page: 1, from: 0 }]);
  });

  test('a part that loses its last page goes, unless it is the active one', () => {
    expect(apply(plan([[1], [5]]), { type: 'toggle', page: 1 })).toEqual(plan([[1, 5]], 0));
    expect(apply(plan([[1], [5]]), { type: 'toggle', page: 5 })).toEqual(plan([[1], []]));
  });

  test('a new part may start with a page, which moves to it', () => {
    expect(apply(plan([[0, 1]]), { type: 'new-part', page: 1 })).toEqual(plan([[0], [1]]));
  });

  test('a second new part in a row does not leave an empty one behind', () => {
    expect(apply(plan([[0]]), { type: 'new-part' }, { type: 'new-part' })).toEqual(plan([[0], []]));
  });
});

describe('editing the list of parts', () => {
  const three = plan([[0], [1], [2]], 1);

  test('choosing a part makes it active', () => {
    expect(apply(three, { type: 'activate', part: 2 }).active).toBe(2);
  });

  test('a part can be deleted; its pages are left over', () => {
    const next = apply(three, { type: 'delete-part', part: 1 });
    expect(next).toEqual(plan([[0], [2]], 1));
    expect(unassigned(next, 4)).toEqual([1, 3]);
  });

  test('deleting the only part leaves one empty part', () => {
    expect(apply(plan([[0, 1]]), { type: 'delete-part', part: 0 })).toEqual(emptyPlan());
  });

  test('parts can be put in another order, and the active part stays the same part', () => {
    expect(apply(three, { type: 'move-part', from: 1, to: 0 })).toEqual(plan([[1], [0], [2]], 0));
    expect(apply(three, { type: 'move-part', from: 0, to: 2 })).toEqual(plan([[1], [2], [0]], 0));
  });

  test('typed pages replace those of the part, taking them from other parts', () => {
    const { plan: next, moved } = editParts(
      three,
      { type: 'set-pages', part: 0, pages: [2, 4, 0] },
      context,
    );
    expect(next).toEqual(plan([[0, 2, 4], [1]], 1));
    expect(moved).toEqual([{ page: 2, from: 2 }]);
  });

  test('the rest of the pages go into a new part', () => {
    expect(apply(plan([[1, 2], [5]]), { type: 'rest' })).toEqual(
      plan([[1, 2], [5], [0, 3, 4, 6, 7, 8, 9]]),
    );
    const whole = plan([[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]]);
    expect(apply(whole, { type: 'rest' })).toBe(whole);
  });

  test('clearing all starts again', () => {
    expect(apply(three, { type: 'clear' })).toEqual(emptyPlan());
  });
});

describe('presets fill a plan that can still be edited', () => {
  test('every few pages', () => {
    expect(apply(emptyPlan(), { type: 'preset', preset: 'every', every: 4 })).toEqual(
      plan(
        [
          [0, 1, 2, 3],
          [4, 5, 6, 7],
          [8, 9],
        ],
        0,
      ),
    );
  });

  test('at top-level bookmarks, with the pages before the first one as a part of their own', () => {
    expect(apply(emptyPlan(), { type: 'preset', preset: 'bookmarks' })).toEqual(
      plan(
        [
          [0, 1, 2],
          [3, 4, 5, 6],
          [7, 8, 9],
        ],
        0,
      ),
    );
  });

  test('by file size, with the parts that the engine worked out', () => {
    const parts = [[0, 1, 2], [3], [4, 5, 6, 7, 8, 9]];
    const made = apply(plan([[1]]), { type: 'preset', preset: 'size', parts });
    expect(made).toEqual(plan(parts, 0));
    expect(apply(made, { type: 'toggle', page: 3 }).parts).toEqual([
      [0, 1, 2, 3],
      [4, 5, 6, 7, 8, 9],
    ]);
  });

  test('at bookmarks, in a file without any, changes nothing and says why', () => {
    const before = plan([[1]]);
    const result = editParts(
      before,
      { type: 'preset', preset: 'bookmarks' },
      { count: 4, chapters: [] },
    );
    expect(result.plan).toBe(before);
    expect(result.problem).toBe('no-bookmarks');
  });

  test('one file per page, for files of thousands of pages', () => {
    const many = editParts(
      emptyPlan(),
      { type: 'preset', preset: 'pages' },
      {
        count: 2000,
        chapters: [],
      },
    ).plan;
    expect(many.parts).toHaveLength(2000);
    expect(many.parts[1999]).toEqual([1999]);
  });

  test('a preset, then editing by hand', () => {
    const edited = apply(
      emptyPlan(),
      { type: 'preset', preset: 'every', every: 5 },
      { type: 'activate', part: 0 },
      { type: 'toggle', page: 5 },
    );
    expect(edited).toEqual(
      plan(
        [
          [0, 1, 2, 3, 4, 5],
          [6, 7, 8, 9],
        ],
        0,
      ),
    );
  });
});

test('the files made are the parts with pages, in order', () => {
  expect(outputParts(plan([[3], [], [0, 1]], 1))).toEqual([[3], [0, 1]]);
});
