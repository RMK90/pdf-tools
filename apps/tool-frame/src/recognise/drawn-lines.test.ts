import { describe, expect, test } from 'vitest';
import type { Box } from '@pdf-tools/reading';
import { drawnLines } from './drawn-lines.ts';
import { evenLight, type Grey } from './picture.ts';

const DPI = 200;
/** In points. */
const [WIDE, HIGH] = [360, 288];
type Shape = readonly [left: number, top: number, right: number, bottom: number, light?: number];

/** A sheet with black boxes, given in points and turned clockwise around its middle, as in a crooked scan. */
function sheet(shapes: readonly Shape[], slant = 0): Grey {
  const [width, height] = [(WIDE * DPI) / 72, (HIGH * DPI) / 72];
  const dots = new Uint8Array(width * height).fill(255);
  const angle = (slant * Math.PI) / 180;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  for (const [left, top, right, bottom, light = 0] of shapes) {
    // Only the dots around the shape: a page has a million, and one of these has a hundred shapes.
    const corners = [left, right].flatMap((x) =>
      [top, bottom].map((y): readonly [number, number] => {
        const [across, down] = [x - WIDE / 2, y - HIGH / 2];
        return [across * cos - down * sin + WIDE / 2, down * cos + across * sin + HIGH / 2];
      }),
    );
    const range = (side: 0 | 1, end: number) => {
      const all = corners.map((corner) => (corner[side] * DPI) / 72);
      return [
        Math.max(0, Math.floor(Math.min(...all)) - 1),
        Math.min(end, Math.ceil(Math.max(...all)) + 1),
      ] as const;
    };
    const [[fromX, toX], [fromY, toY]] = [range(0, width), range(1, height)];
    for (let y = fromY; y < toY; y++)
      for (let x = fromX; x < toX; x++) {
        const [across, down] = [
          ((x + 0.5) * 72) / DPI - WIDE / 2,
          ((y + 0.5) * 72) / DPI - HIGH / 2,
        ];
        const [px, py] = [
          across * cos + down * sin + WIDE / 2,
          down * cos - across * sin + HIGH / 2,
        ];
        if (px >= left && px < right && py >= top && py < bottom) dots[y * width + x] = light;
      }
  }
  return { width, height, dots };
}
const find = (shapes: readonly Shape[], slant = 0, words: readonly Box[] = []) =>
  drawnLines(evenLight(sheet(shapes, slant), DPI), { size: [WIDE, HIGH], dpi: DPI, slant, words });
/** Three rows and two columns between lines of a point. */
const grid: readonly Shape[] = [
  ...[60, 90, 120, 150].map((y): Shape => [40, y, 300, y + 1]),
  ...[40, 170, 299].map((x): Shape => [x, 60, x + 1, 151]),
];
const near = (box: Box | undefined, [left, top, right, bottom]: Box, by = 3) => {
  expect(box).toBeDefined();
  for (const [at, side] of [left, top, right, bottom].entries())
    expect(Math.abs((box?.[at] ?? Infinity) - side)).toBeLessThanOrEqual(by);
};
const isAcross = ([left, top, right, bottom]: Box) => right - left > bottom - top;

describe.each([0, 1.5, -2])('on a page that leans by %s degrees', (slant) => {
  test('the lines of a table are found, where they stand on the level page', () => {
    const found = find(grid, slant);
    const across = found.filter(isAcross).sort((a, b) => a[1] - b[1]);
    const upright = found.filter((one) => !isAcross(one)).sort((a, b) => a[0] - b[0]);
    expect(across).toHaveLength(4);
    expect(upright).toHaveLength(3);
    near(across[1], [40, 90, 300, 91]);
    near(upright[1], [170, 60, 171, 151]);
    // Thin enough to be taken for lines by whoever reads the page.
    for (const [left, top, right, bottom] of found)
      expect(Math.min(right - left, bottom - top)).toBeLessThanOrEqual(2);
  });
});

test('a hairline and one with small gaps are lines too', () => {
  const dashed = Array.from({ length: 9 }, (_, at): Shape => [
    40 + at * 30,
    200,
    67 + at * 30,
    201,
  ]);
  const found = find([[40, 100, 300, 100.4, 60], ...dashed]);
  expect(found).toHaveLength(2);
});

test('print, dots, a picture and a short stroke are none', () => {
  const stems = Array.from({ length: 40 }, (_, at): Shape => [40 + at * 6, 60, 42 + at * 6, 70]);
  const dots = Array.from({ length: 60 }, (_, at): Shape => [40 + at * 4, 100, 41 + at * 4, 101]);
  expect(find([...stems, ...dots, [60, 130, 200, 200], [240, 150, 256, 151]])).toEqual([]);
});

test('a stroke inside of a word is a part of its letters', () => {
  const stroke: Shape = [100, 104, 140, 106];
  expect(find([stroke])).toHaveLength(1);
  expect(find([stroke], 0, [[95, 95, 145, 112]])).toEqual([]);
});

test('a page without anything has no lines', () => {
  expect(find([])).toEqual([]);
});
