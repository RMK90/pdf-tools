import { expect, test } from 'vitest';
import { sheetLayout, sheetPapers, type SheetPaper } from './print-sheet-plan.ts';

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
  ['a4', 35, 45, 30],
] as const)('%s holds photos of %s x %s mm', (paper, width, height, count) => {
  expect(sheetLayout({ width, height }, paper).places).toHaveLength(count);
});

test('photos keep their size, stay on the paper, and leave a gap to cut in', () => {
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
        expect(apart).toBeGreaterThanOrEqual(2 - 1e-9);
      }
    }
  }
});

test('a photo larger than the paper has no place on it', () => {
  expect(sheetLayout({ width: 120, height: 160 }, 'photo').places).toEqual([]);
});
