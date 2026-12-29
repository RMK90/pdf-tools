import type * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { lettersOf } from './letters.ts';

type Drawn = readonly [text: string, quad: readonly number[], origin: readonly [number, number]];

/** A page on which the engine finds these letters, each list in a line of its own. */
const pageWith = (...lines: (readonly Drawn[])[]) =>
  ({
    toStructuredText: () => ({
      walk: ({
        beginLine,
        onChar,
      }: {
        beginLine: () => void;
        onChar: (...all: unknown[]) => void;
      }) => {
        for (const line of lines) {
          beginLine();
          for (const [text, quad, origin] of line) onChar(text, origin, undefined, 10, quad);
        }
      },
      destroy: () => undefined,
    }),
  }) as unknown as mupdf.Page;

test('a letter without width that comes first is turned like the one after it', () => {
  // Up the page, as in the head of a table. Lam and meem have one shape, and the first has no width in it.
  const turned: Drawn[] = [
    ['م', [90, 200, 90, 200, 102, 200, 102, 200], [99, 200]],
    ['ل', [90, 200, 90, 195, 102, 200, 102, 195], [99, 200]],
  ];
  const upright: Drawn[] = [
    ['م', [50, 90, 50, 90, 50, 102, 50, 102], [50, 99]],
    ['ل', [50, 90, 55, 90, 50, 102, 55, 102], [50, 99]],
  ];
  const letters = lettersOf(pageWith(turned, upright));
  expect(letters.map(({ turn }) => turn)).toEqual([-90, -90, 0, 0]);
  expect(letters.map(({ isFirst }) => isFirst)).toEqual([true, false, true, false]);
});

test('the sides of a slanted letter are where it stands on its line', () => {
  // Slanted by 3 in 12, and it stands on its line at 99, a quarter of its height from below.
  const [letter] = lettersOf(pageWith([['a', [53, 90, 58, 90, 50, 102, 55, 102], [50.75, 99]]]));
  expect([letter?.left, letter?.right]).toEqual([50.75, 55.75]);
  expect([letter?.top, letter?.bottom]).toEqual([90, 102]);
});
