import { describe, expect, test } from 'vitest';
import { boxFrom, cropTarget, moveCrop, resizeCrop, startCrop } from './picture-crop.ts';

const photo = { width: 4000, height: 3000 };
const target = (shape: string, more = {}) =>
  cropTarget({ shape, width: 800, height: 600, widthCm: 5, heightCm: 5, ...more });

describe('what is wanted', () => {
  test.each([
    ['free', { ratio: undefined, isRound: false }],
    ['1x1', { ratio: 1, isRound: false }],
    ['16x9', { ratio: 16 / 9, isRound: false }],
    ['9x16', { ratio: 9 / 16, isRound: false }],
    ['round', { ratio: 1, isRound: true }],
    ['pixels', { ratio: 800 / 600, isRound: false, size: { width: 800, height: 600 } }],
    // At 300 dots per inch, which the file then says as well.
    ['4x6cm', { ratio: 472 / 709, isRound: false, size: { width: 472, height: 709 }, dpi: 300 }],
    ['cm', { ratio: 1, isRound: false, size: { width: 591, height: 591 }, dpi: 300 }],
  ])('%s', (shape, wanted) => {
    expect(target(shape)).toEqual(wanted);
  });
});

describe('the box', () => {
  test('starts as large as it can be, in the middle', () => {
    expect(startCrop(photo, undefined)).toEqual({ x: 0, y: 0, width: 4000, height: 3000 });
    expect(startCrop(photo, 1)).toEqual({ x: 500, y: 0, width: 3000, height: 3000 });
    expect(startCrop(photo, 16 / 9)).toEqual({ x: 0, y: 375, width: 4000, height: 2250 });
  });

  test('is drawn from a corner to the pointer, and stays inside', () => {
    expect(boxFrom({ x: 100, y: 200 }, { x: 600, y: 900 }, photo, undefined)).toEqual({
      x: 100,
      y: 200,
      width: 500,
      height: 700,
    });
    expect(boxFrom({ x: 600, y: 900 }, { x: -50, y: 9000 }, photo, undefined)).toEqual({
      x: 0,
      y: 900,
      width: 600,
      height: 2100,
    });
  });

  test.each([
    [
      { x: 1000, y: 1000 },
      { x: 1500, y: 1100 },
      { x: 1000, y: 1000, width: 500, height: 500 },
    ],
    [
      { x: 1000, y: 1000 },
      { x: 900, y: 500 },
      { x: 500, y: 500, width: 500, height: 500 },
    ],
    // No room for a square of 900 above, so it gets smaller instead of losing its shape.
    [
      { x: 1000, y: 300 },
      { x: 1900, y: 0 },
      { x: 1000, y: 0, width: 300, height: 300 },
    ],
  ])('keeps its shape while it is drawn', (from, to, box) => {
    expect(boxFrom(from, to, photo, 1)).toEqual(box);
  });

  test('is nothing after a press that hardly moved', () => {
    expect(boxFrom({ x: 5, y: 5 }, { x: 6, y: 6 }, photo, undefined)).toBeUndefined();
  });

  test('moves, but not out of the picture', () => {
    const box = { x: 500, y: 0, width: 3000, height: 3000 };
    expect(moveCrop(box, { x: 200, y: 10 }, photo)).toEqual({ ...box, x: 700 });
    expect(moveCrop(box, { x: -900, y: 0 }, photo)).toEqual({ ...box, x: 0 });
  });

  test('gets larger and smaller with the keyboard, from its top left corner', () => {
    const box = { x: 100, y: 100, width: 400, height: 200 };
    expect(resizeCrop(box, { x: 10, y: 0 }, photo, undefined)).toEqual({ ...box, width: 410 });
    expect(resizeCrop(box, { x: 0, y: -10 }, photo, undefined)).toEqual({ ...box, height: 190 });
    expect(resizeCrop(box, { x: 10, y: 0 }, photo, 2)).toEqual({ ...box, width: 410, height: 205 });
    expect(resizeCrop(box, { x: 9000, y: 0 }, photo, 2)).toEqual({
      ...box,
      width: 3900,
      height: 1950,
    });
    expect(resizeCrop(box, { x: -9000, y: 0 }, photo, undefined).width).toBe(1);
  });
});
