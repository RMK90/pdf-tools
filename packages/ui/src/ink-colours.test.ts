import { expect, test } from 'vitest';
import { hasColour, kinIn, onePerKin, recoloured, type Kin } from './ink-colours.ts';
import { inkContent } from './ink.ts';

/** One signature in several colours is one signature. */
const [black, blue] = [
  [0, 0, 0],
  [0, 0, 1],
] as const;
const drawn = inkContent(
  [
    [
      [0, 0],
      [10, 20],
    ],
  ],
  5,
  black,
);
if (drawn === undefined) throw new Error('nothing was drawn');
const picture = { size: [10, 20] } as unknown as Kin['picture'];
const first = { id: 1, content: drawn, picture };
const second = { id: 2, from: 1, content: recoloured(drawn, blue), picture };
const other = { id: 3, content: drawn, picture };

test('another colour leaves everything else as it was', () => {
  expect(recoloured(drawn, blue)).toEqual({ ...drawn, color: blue });
  expect(hasColour(drawn)).toBe(true);
});

test('a picture has no colour to change', () => {
  const content = { type: 'picture', picture: new Blob() } as const;
  expect(hasColour(content)).toBe(false);
  expect(recoloured(content, blue)).toBe(content);
});

test('a colour that was there before is found again, and not that of another signature', () => {
  const made = [first, second, other];
  expect(kinIn(made, first, blue)).toBe(second);
  expect(kinIn(made, second, black)).toBe(first);
  expect(kinIn(made, other, blue)).toBeUndefined();
});

test('each signature is offered once, in its last colour', () => {
  expect(onePerKin([first, other, second])).toEqual([second, other]);
});
