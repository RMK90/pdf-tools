import { expect, test } from 'vitest';
import type { Grey } from './picture.ts';
import { piecesOf } from './pieces.ts';

/** A picture in signs: "#" is ink. */
const drawn = (...rows: readonly string[]): Grey => ({
  width: rows[0]?.length ?? 0,
  height: rows.length,
  dots: Uint8Array.from(rows.join(''), (sign) => (sign === '#' ? 20 : 230)),
});

test.each([
  ['paper alone', 0, ['....', '....']],
  ['dots that touch at a corner are one', 1, ['#...', '.#..', '..#.']],
  ['dots apart', 3, ['#.#', '...', '#..']],
  ['two arms that meet below, and below again', 1, ['#.#.#', '#.#.#', '#####']],
  ['a ring, and a dot in it', 2, ['#####', '#...#', '#.#.#', '#...#', '#####']],
  ['the end of a row does not touch the next one', 2, ['..#', '...', '#..']],
])('%s', (_name, count, rows) => {
  expect(piecesOf(drawn(...rows))).toBe(count);
});
