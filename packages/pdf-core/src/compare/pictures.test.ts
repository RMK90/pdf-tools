import { expect, test } from 'vitest';
import { differentAreas, type Look } from './pictures.ts';

/** Grey that gets darker to the right, with a black square if asked for. */
function look(width: number, height: number, square?: readonly [number, number]): Look {
  const stride = width * 3;
  const pixels = new Uint8ClampedArray(stride * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const isIn =
        square !== undefined &&
        x >= square[0] &&
        x < square[0] + 16 &&
        y >= square[1] &&
        y < square[1] + 16;
      pixels.fill(isIn ? 0 : 255 - x, y * stride + x * 3, y * stride + x * 3 + 3);
    }
  return { width, height, stride, pixels };
}

test('a page that is a pixel smaller, as after rounding, is the same page', () => {
  expect(differentAreas(look(160, 160), look(159, 159), [])).toEqual([]);
  expect(differentAreas(look(159, 159), look(160, 160), [])).toEqual([]);
});

test('finds what is different, and not where it is known to be', () => {
  const [before, after] = [look(160, 160), look(160, 160, [80, 40])];
  const area = { x: 0.5, y: 0.25, width: 0.1, height: 0.1 };
  const found = differentAreas(before, after, []);
  expect(found).toHaveLength(1);
  for (const [side, share] of Object.entries(area))
    expect(found[0]).toHaveProperty(side, expect.closeTo(share));
  expect(differentAreas(before, after, [area])).toEqual([]);
});
