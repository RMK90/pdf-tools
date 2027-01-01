import { expect, test } from 'vitest';
import type { PageItem, Rotation } from '../../pages.ts';
import { gapAt, layoutOf, placeOf, ratioOf, rowsIn, tilesIn } from './tile-layout.ts';

const A4 = Math.SQRT2;
const items = (count: number, rotation: Rotation = 0): PageItem[] =>
  Array.from({ length: count }, (_, page) => ({ page, rotation }));

test('a wide window has as many large pages in a row as fit, and a phone two', () => {
  const wide = layoutOf('wide', 1440, A4);
  expect(wide.columns).toBe(7);
  expect(wide.box).toEqual({ width: 150, height: 212 });
  for (const width of [320, 390, 430]) {
    const phone = layoutOf('phone', width, A4);
    expect(phone.columns).toBe(2);
    // Both, the room between them and that at the sides are all there is.
    expect(2 * phone.box.width + phone.gap.across + 2 * phone.edge.across).toBeLessThanOrEqual(
      width,
    );
    expect(phone.box.width).toBeGreaterThanOrEqual(110);
  }
  expect(layoutOf('panel', 168, A4).columns).toBe(1);
  // Nothing was measured yet.
  expect(layoutOf('wide', 0, A4).columns).toBe(1);
});

test('the room for a page is as high as the highest page as it is turned now', () => {
  const portrait = [{ width: 100, height: 141 }];
  const all = (rotation: Rotation) => [{ page: 0, rotation }];
  expect(ratioOf(all(0), portrait)).toBeCloseTo(1.41);
  expect(ratioOf(all(90), portrait)).toBeCloseTo(0.709, 2);
  // A receipt is drawn narrower, not as high as a tower.
  expect(ratioOf(all(0), [{ width: 10, height: 100 }])).toBe(1.45);
  expect(ratioOf([], [])).toBeGreaterThan(1);
});

test('only the rows in view are drawn, with a few above and below', () => {
  const layout = layoutOf('wide', 1440, A4);
  const count = 2000;
  const { first, last } = rowsIn(layout, count, { top: 20 * layout.row, height: 800 });
  expect(first).toBeGreaterThan(15);
  expect(last).toBeLessThan(28);
  expect(tilesIn(layout, count, { first, last })).toHaveLength((last - first + 1) * 7);
  // The last row is not full.
  const end = rowsIn(layout, count, { top: 1e6, height: 800 });
  expect(tilesIn(layout, count, end).at(-1)).toBe(1999);
});

test('a place in the grid is a gap between two pages, in the row under the pointer', () => {
  const layout = layoutOf('wide', 1440, A4);
  const middle = (position: number) => {
    const { across, down } = placeOf(layout, position);
    return { across: across + layout.box.width / 2, down: down + layout.box.height / 2 };
  };
  const at = (position: number, by: number) => {
    const { across, down } = middle(position);
    return gapAt(layout, 10, { across: across + by, down });
  };
  expect(at(2, -5)).toEqual({ gap: 2, row: 0, column: 2 });
  expect(at(2, 5)).toEqual({ gap: 3, row: 0, column: 3 });
  // At the end of a row it stays there, though the next row begins with the same gap.
  expect(at(6, 60)).toEqual({ gap: 7, row: 0, column: 7 });
  expect(at(7, -60)).toEqual({ gap: 7, row: 1, column: 0 });
  // Beside the last page, below all of them, and above.
  expect(at(9, 900)).toEqual({ gap: 10, row: 1, column: 3 });
  expect(gapAt(layout, 10, { across: 900, down: 9000 })).toEqual({ gap: 10, row: 1, column: 3 });
  expect(gapAt(layout, 10, { across: -50, down: -50 })).toEqual({ gap: 0, row: 0, column: 0 });
});

test('in one column a gap lies above or below a page', () => {
  const layout = layoutOf('panel', 168, A4);
  const { down } = placeOf(layout, 3);
  const { height } = layout.box;
  expect(gapAt(layout, 9, { across: 80, down: down + height / 2 - 5 }).gap).toBe(3);
  expect(gapAt(layout, 9, { across: 80, down: down + height / 2 + 5 }).gap).toBe(4);
  expect(gapAt(layout, 9, { across: 80, down: 9999 }).gap).toBe(9);
  expect(items(1)).toHaveLength(1);
});
