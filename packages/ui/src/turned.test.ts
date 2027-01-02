import { expect, test } from 'vitest';
import { initialPages, editPages, type Rotation } from './pages.ts';
import {
  onPage,
  ownBox,
  pageOf,
  placedOn,
  placeInFile,
  seenBox,
  seenPage,
  turnBetween,
  turnBox,
  turnShape,
} from './turned.ts';

const turns = [0, 90, 180, 270] as const satisfies readonly Rotation[];
const page = { width: 400, height: 600 };
const box = { x: 10, y: 20, width: 100, height: 30 };

test('a box goes round with its page, clockwise', () => {
  // The top left corner of the page is at the top right after a quarter turn.
  expect(turnBox(box, 90, page)).toEqual({ x: 550, y: 10, width: 30, height: 100 });
  expect(turnBox(box, 180, page)).toEqual({ x: 290, y: 550, width: 100, height: 30 });
  expect(turnBox(box, 270, page)).toEqual({ x: 20, y: 290, width: 30, height: 100 });
  let round = box;
  let shape = page;
  for (let count = 0; count < 4; count++) {
    round = turnBox(round, 90, shape);
    shape = turnShape(shape, 90);
  }
  expect(round).toEqual(box);
});

test('what was put on a page stays with it, whichever way both are turned', () => {
  for (const placed of turns) {
    for (const now of turns) {
      const before = { by: placed, ...turnShape(page, placed) };
      const seen = { by: now, ...turnShape(page, now) };
      const thing = placedOn(before);
      expect(pageOf(thing, seen)).toEqual(before);
      const shown = seenBox(thing, box, seen);
      expect(shown.turn).toBe(turnBetween(placed, now));
      // Moving it as it is seen and looking at it again gives the same.
      expect(ownBox(thing, shown.box, seen)).toEqual(box);
    }
  }
});

test('on a page as it is in the file, nothing is added to a thing', () => {
  expect(placedOn({ by: 0, ...page })).toEqual({});
  expect(placeInFile({}, { x: 10, y: 20 })).toEqual({ at: [10, 20] });
});

test('in the file, a thing stands so that turning its page makes it upright', () => {
  // The page lies on its side, 600 wide. Its top left corner is the bottom left one in the file.
  const on = { by: 90, width: 600, height: 400 } as const;
  expect(placeInFile({ on }, { x: 0, y: 0 })).toEqual({ at: [0, 600], rotation: 270 });
  expect(placeInFile({ on }, { x: 600, y: 400 })).toEqual({ at: [400, 0], rotation: 270 });
});

test('the page that is seen follows its turns, wherever it stands', () => {
  let pages = initialPages([page, { width: 300, height: 200 }]);
  pages = editPages(pages, { type: 'move', from: 0, to: 1 }).state;
  pages = editPages(pages, { type: 'rotate', pages: [1], turn: 90 }).state;
  expect(seenPage(pages, 0)).toEqual({ by: 90, width: 600, height: 400 });
  expect(seenPage(pages, 1)).toEqual({ by: 0, width: 300, height: 200 });
  expect(seenPage(pages, 7)).toBeUndefined();
});

test('on another page a thing stands as it was seen, however either page is turned', () => {
  for (const before of turns)
    for (const now of turns)
      for (const other of turns) {
        const first = { by: now, ...turnShape(page, now) };
        const there = { by: other, ...turnShape(page, other) };
        const on = placedOn({ by: before, ...turnShape(page, before) });
        const thing = { key: 1, page: 0, ...on };
        const { turn } = seenBox(thing, ownBox(thing, box, first), first);
        const moved = onPage(thing, 1, there, turn);
        expect(moved).toMatchObject({ key: 1, page: 1 });
        expect(seenBox(moved, ownBox(moved, box, there), there)).toEqual({ box, turn });
      }
});
