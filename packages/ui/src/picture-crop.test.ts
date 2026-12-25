import { describe, expect, test } from 'vitest';
import { resizeWithin } from './box-drag.ts';
import { cropTarget, pictureRules, startCrop } from './picture-crop.ts';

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

  test('gets larger and smaller with the keyboard, from its top left corner', () => {
    const box = { x: 100, y: 100, width: 400, height: 200 };
    const resized = (x: number, y: number, ratio?: number) =>
      resizeWithin(box, { x, y }, pictureRules(photo, ratio));
    expect(resized(10, 0)).toEqual({ ...box, width: 410 });
    expect(resized(0, -10)).toEqual({ ...box, height: 190 });
    expect(resized(10, 0, 2)).toEqual({ ...box, width: 410, height: 205 });
    expect(resized(9000, 0, 2)).toEqual({ ...box, width: 3900, height: 1950 });
    expect(resized(-9000, 0).width).toBe(20);
  });
});
