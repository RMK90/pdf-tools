import { describe, expect, test } from 'vitest';
import {
  drawnParts,
  editParts,
  emptyPlan,
  isLostAsCuts,
  outputParts,
  splitProblem,
  startPlan,
  unassigned,
  type PartEdit,
  type SplitPlan,
} from './split-parts.ts';

/** A file of ten pages, with top-level bookmarks on pages 3 and 7 (counted from 0). */
const context = { count: 10, chapters: [3, 7] };
const apply = (plan: SplitPlan, ...edits: PartEdit[]) =>
  edits.reduce((current, edit) => editParts(current, edit, context).plan, plan);
const plan = (parts: number[][], active = parts.length - 1): SplitPlan => ({
  ...emptyPlan(),
  parts,
  active,
});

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

/** The first and last page of each stretch, counted from 1. */
const stretches = ({ parts }: SplitPlan) =>
  parts.map((part) => `${String((part[0] ?? 0) + 1)}-${String((part.at(-1) ?? 0) + 1)}`);
const start = () => startPlan(10);

describe('cutting between pages', () => {
  test('a new file is one stretch without a cut, which makes nothing yet', () => {
    expect(start().way).toBe('cuts');
    expect(stretches(start())).toEqual(['1-10']);
    expect(splitProblem(start(), 10)).toBe('parts.needsCut');
    expect(splitProblem(startPlan(1), 1)).toBe('parts.onePage');
  });

  test('a cut makes two files, and the same cut again takes it away', () => {
    const one = apply(start(), { type: 'cut', after: 2 });
    expect(stretches(one)).toEqual(['1-3', '4-10']);
    expect(splitProblem(one, 10)).toBeUndefined();
    const two = apply(one, { type: 'cut', after: 5 });
    expect(stretches(two)).toEqual(['1-3', '4-6', '7-10']);
    expect(stretches(apply(two, { type: 'cut', after: 2 }))).toEqual(['1-6', '7-10']);
  });

  test('nothing is cut after the last page or outside of the file', () => {
    for (const after of [9, 10, -1]) {
      const before = start();
      expect(apply(before, { type: 'cut', after })).toBe(before);
    }
  });

  test('a stretch left out makes no file, and the others are numbered without it', () => {
    const three = apply(start(), { type: 'cut', after: 2 }, { type: 'cut', after: 5 });
    const out = apply(three, { type: 'leave-out', part: 1 });
    expect(outputParts(out)).toEqual([
      [0, 1, 2],
      [6, 7, 8, 9],
    ]);
    const drawn = drawnParts(out);
    expect(drawn.get(0)).toBe(0);
    expect(drawn.get(3)).toBe('out');
    expect(drawn.get(6)).toBe(1);
    expect(outputParts(apply(out, { type: 'leave-out', part: 1 }))).toHaveLength(3);
  });

  test('a cut in a stretch left out leaves both out; joined to a file, its pages come back', () => {
    const out = apply(start(), { type: 'cut', after: 4 }, { type: 'leave-out', part: 1 });
    const halves = apply(out, { type: 'cut', after: 6 });
    expect(stretches(halves)).toEqual(['1-5', '6-7', '8-10']);
    expect(outputParts(halves)).toEqual([[0, 1, 2, 3, 4]]);
    const joined = apply(halves, { type: 'cut', after: 4 });
    expect(outputParts(joined)).toEqual([[0, 1, 2, 3, 4, 5, 6]]);
  });

  test('with everything left out there is nothing to make', () => {
    const none = apply(
      start(),
      { type: 'cut', after: 4 },
      { type: 'leave-out', part: 0 },
      { type: 'leave-out', part: 1 },
    );
    expect(splitProblem(none, 10)).toBe('parts.needsFile');
  });

  test('without a cut no page is drawn as part of a file', () => {
    expect(drawnParts(start()).size).toBe(0);
  });

  test('removing all cuts goes back to where I choose', () => {
    const cut = apply(start(), { type: 'way', way: 'pages' }, { type: 'clear' });
    expect(cut).toEqual(start());
  });
});

describe('the ways place cuts, which can still be changed', () => {
  test('every few pages, again at each other number', () => {
    const two = apply(start(), { type: 'way', way: 'every' });
    expect(two.parts).toHaveLength(5);
    const four = apply(two, { type: 'every', every: 4 });
    expect(stretches(four)).toEqual(['1-4', '5-8', '9-10']);
    expect(stretches(apply(four, { type: 'cut', after: 3 }))).toEqual(['1-8', '9-10']);
  });

  test('at top-level bookmarks, with the pages before the first one as a file of their own', () => {
    expect(stretches(apply(start(), { type: 'way', way: 'bookmarks' }))).toEqual([
      '1-3',
      '4-7',
      '8-10',
    ]);
  });

  test('one file per page, for files of thousands of pages', () => {
    const { plan: many } = editParts(
      startPlan(4000),
      { type: 'way', way: 'pages' },
      { count: 4000, chapters: [] },
    );
    expect(many.parts).toHaveLength(4000);
    expect(many.parts[3999]).toEqual([3999]);
  });

  test('by file size, once the engine has worked it out', () => {
    const waiting = apply(start(), { type: 'way', way: 'size' });
    expect(splitProblem(waiting, 10)).toBe('parts.measuring');
    // Until then no cut is placed by hand, which the answer would take away.
    expect(apply(waiting, { type: 'cut', after: 2 })).toBe(waiting);
    const parts = [[0, 1, 2], [3], [4, 5, 6, 7, 8, 9]];
    const made = apply(waiting, { type: 'sized', limit: waiting.limit, parts });
    expect(stretches(made)).toEqual(['1-3', '4-4', '5-10']);
    expect(splitProblem(made, 10)).toBeUndefined();
  });

  test('an answer for another size, or for a way left meanwhile, changes nothing', () => {
    const parts = [[0], [1, 2, 3, 4, 5, 6, 7, 8, 9]];
    const waiting = apply(start(), { type: 'way', way: 'size' }, { type: 'limit', limit: 3 });
    expect(apply(waiting, { type: 'sized', limit: 10, parts })).toBe(waiting);
    const left = apply(waiting, { type: 'way', way: 'every' });
    expect(apply(left, { type: 'sized', limit: 3, parts })).toBe(left);
  });

  test('where I choose keeps the cuts that are there', () => {
    const every = apply(start(), { type: 'way', way: 'every' }, { type: 'way', way: 'cuts' });
    expect(every.parts).toHaveLength(5);
  });
});

describe('picking pages for each file, and back', () => {
  test('without a cut it begins with an empty file', () => {
    expect(apply(start(), { type: 'way', way: 'pick' }).parts).toEqual([[]]);
  });

  test('cuts become files, without what was left out, and come back as they were', () => {
    const cut = apply(
      start(),
      { type: 'cut', after: 2 },
      { type: 'cut', after: 5 },
      { type: 'leave-out', part: 1 },
    );
    const picked = apply(cut, { type: 'way', way: 'pick' });
    expect(picked.parts).toEqual([
      [0, 1, 2],
      [6, 7, 8, 9],
    ]);
    expect(isLostAsCuts(picked)).toBe(false);
    const back = apply(picked, { type: 'way', way: 'cuts' });
    expect(stretches(back)).toEqual(['1-3', '4-6', '7-10']);
    expect(outputParts(back)).toEqual(outputParts(cut));
  });

  test('scattered pages or files in another order would be lost', () => {
    expect(isLostAsCuts(plan([[0, 2]]))).toBe(true);
    expect(
      isLostAsCuts(
        plan([
          [4, 5],
          [0, 1],
        ]),
      ),
    ).toBe(true);
    expect(isLostAsCuts(plan([[0, 1], [], [4, 5]]))).toBe(false);
    expect(isLostAsCuts(emptyPlan())).toBe(false);
    expect(stretches(apply(plan([[0, 2]]), { type: 'way', way: 'cuts' }))).toEqual(['1-10']);
  });
});

test('the files made are the parts with pages, in order', () => {
  expect(outputParts(plan([[3], [], [0, 1]], 1))).toEqual([[3], [0, 1]]);
});
