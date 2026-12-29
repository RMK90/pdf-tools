import { describe, expect, test } from 'vitest';
import { dpiOf, evenLight, greyOf, pgm, scaleFor, type Grey } from './picture.ts';
import { unreadShare } from './unread.ts';

describe('scaleFor and dpiOf', () => {
  test.each([
    ['A4', [595, 842], 200, 200],
    ['A3', [842, 1191], 200, 200],
    ['a photo of 4000 by 3000 dots, as a page of 3000 by 2250 points', [3000, 2250], 111, 279],
  ] as const)('%s', (_name, size, shown, paper) => {
    const scale = scaleFor(size);
    expect(Math.round(scale * 72)).toBe(shown);
    expect(Math.round(dpiOf({ width: size[0] * scale }, size))).toBe(paper);
  });
});

test('greyOf weighs the colours, and pgm says the size before the dots', () => {
  const pixels = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255, 0, 255, 0, 255]);
  const grey = greyOf({ width: 3, height: 1, pixels });
  expect([...grey.dots]).toEqual([255, 0, 149]);
  expect(Buffer.from(pgm(grey)).toString('latin1')).toBe('P5\n3 1\n255\n\u00FF\u0000\u0095');
});

/** Lines of small black boxes, like print, on paper as bright as "light" says. */
function sheet(light: (x: number) => number): Grey {
  const [width, height] = [600, 400];
  const isInk = (x: number, y: number) => y % 40 >= 20 && y % 40 < 34 && x % 12 < 5 && x > 40;
  const dots = new Uint8Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) dots[y * width + x] = light(x) * (isInk(x, y) ? 0.2 : 1);
  return { width, height, dots };
}

test('evenLight makes shadow white and leaves print dark', () => {
  const { width, dots } = evenLight(
    sheet((x) => 240 - x / 4),
    200,
  );
  const at = (x: number, y: number) => dots[y * width + x] ?? 0;
  for (const x of [58, 298, 586]) {
    expect(at(x, 5)).toBeGreaterThan(215);
    expect(at(Math.floor(x / 12) * 12 + 2, 26)).toBeLessThan(80);
  }
});

describe('unreadShare', () => {
  const page = sheet(() => 255);
  const share = (boxes: readonly (readonly [number, number, number, number])[], slant = 0) =>
    unreadShare(page, { dpi: 200, slant, boxes });
  test('nothing read is all, everything read is nothing, and half is half', () => {
    expect(share([])).toBe(1);
    expect(share([[0, 0, 600, 400]])).toBe(0);
    expect(share([[0, 0, 600, 200]])).toBeCloseTo(0.5, 1);
  });
  test('boxes count where they stand on the crooked page', () => {
    // The right half of the level page, seen on a sheet that lies on its side.
    const half = share([[300, 0, 600, 400]], 45);
    expect(half).toBeGreaterThan(0.4);
    expect(half).toBeLessThan(0.7);
  });
  test('an empty page has no print to leave out', () => {
    const empty = { ...page, dots: new Uint8Array(page.dots.length).fill(255) };
    expect(unreadShare(empty, { dpi: 200, slant: 0, boxes: [] })).toBe(0);
  });
});
