import { expect, test } from 'vitest';
import { firstPaper, sheetLayout, sheetPapers, type SheetPaper } from './print-sheet-plan.ts';

const sizes = [
  [35, 45],
  [50.8, 50.8],
  [40, 60],
  [30, 40],
  [40, 50],
  [40, 40],
  [50, 70],
  [26, 32],
] as const;

test.each([
  ['photo', 35, 45, 8],
  ['photo', 50.8, 50.8, 2],
  ['photo', 40, 60, 4],
  ['photo', 30, 40, 9],
  ['inch', 50.8, 50.8, 6],
  ['inch', 35, 45, 8],
  // Turned, eight touch in a row where a gap leaves room for seven.
  ['a4', 35, 45, 32],
] as const)('%s holds photos of %s x %s mm', (paper, width, height, count) => {
  expect(sheetLayout({ width, height }, paper).places).toHaveLength(count);
});

test('photos keep their size and stay on the paper, with a gap unless it costs photos', () => {
  for (const paper of Object.keys(sheetPapers) as SheetPaper[]) {
    for (const [width, height] of sizes) {
      const { page, places } = sheetLayout({ width, height }, paper);
      expect([page.width, page.height].sort((a, b) => a - b)).toEqual(
        Object.values(sheetPapers[paper].size).sort((a, b) => a - b),
      );
      expect(places.length).toBeGreaterThan(0);
      for (const { x, y } of places) {
        expect(x).toBeGreaterThanOrEqual(sheetPapers[paper].margin - 1e-9);
        expect(y).toBeGreaterThanOrEqual(sheetPapers[paper].margin - 1e-9);
        expect(x + width).toBeLessThanOrEqual(page.width - sheetPapers[paper].margin + 1e-9);
        expect(y + height).toBeLessThanOrEqual(page.height - sheetPapers[paper].margin + 1e-9);
      }
      const [first, ...rest] = places;
      for (const other of rest) {
        const apart = Math.max(
          Math.abs(other.x - (first?.x ?? 0)) - width,
          Math.abs(other.y - (first?.y ?? 0)) - height,
        );
        // Touching is allowed, one over the other is not.
        expect(Math.abs(apart) < 1e-9 || apart >= 2 - 1e-9, `${paper} ${String(width)}`).toBe(true);
      }
    }
  }
});

test('six photos of 2 x 2 inches fill a print of 4 x 6 inches, edge to edge', () => {
  const { page, places } = sheetLayout({ width: 50.8, height: 50.8 }, 'inch');
  expect([page.width, page.height].sort((a, b) => a - b)).toEqual([101.6, 152.4]);
  const at = places.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`);
  expect(at).toEqual(['0.0 0.0', '50.8 0.0', '0.0 50.8', '50.8 50.8', '0.0 101.6', '50.8 101.6']);
});

test('a gap stays where it costs no photo', () => {
  const [first, second] = sheetLayout({ width: 35, height: 45 }, 'photo').places;
  expect((second?.x ?? 0) - (first?.x ?? 0)).toBeCloseTo(37);
});

test('the paper of the United States comes first for its photos, and 10 x 15 cm for others', () => {
  expect(firstPaper('US', false)).toBe('inch');
  expect(firstPaper('us-visa', false)).toBe('inch');
  expect(firstPaper('DE', true)).toBe('inch');
  expect(firstPaper('DE', false)).toBe('photo');
});

test('a photo larger than the paper has no place on it', () => {
  expect(sheetLayout({ width: 120, height: 160 }, 'photo').places).toEqual([]);
});
