import { describe, expect, test } from 'vitest';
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

describe('a page that was written anew', () => {
  const mayMove = { mayMove: true };
  /** Black strokes on white, like small letters, each a share of a pixel further to the right. */
  const strokes = (moved: number, count = 4): Look => {
    const made = look(80, 80);
    made.pixels.fill(255);
    for (let at = 0; at < count; at++)
      for (let y = 20; y < 30; y++)
        for (const [step, share] of [1 - moved, moved].entries()) {
          const place = y * made.stride + (20 + at * 5 + step) * 3;
          made.pixels.fill(255 * (1 - share), place, place + 3);
        }
    return made;
  };

  test('may move by a hair', () => {
    expect(differentAreas(strokes(0), strokes(0.3), [])).not.toEqual([]);
    expect(differentAreas(strokes(0), strokes(0.3), [], mayMove)).toEqual([]);
  });

  test('may not lose a stroke, or move by more', () => {
    expect(differentAreas(strokes(0), strokes(0, 3), [], mayMove)).not.toEqual([]);
    expect(differentAreas(strokes(0, 1), look(80, 80, [20, 20]), [], mayMove)).not.toEqual([]);
    const pale = strokes(0, 0);
    pale.pixels.fill(230, 20 * pale.stride, 50 * pale.stride);
    expect(differentAreas(pale, strokes(0, 0), [], mayMove)).not.toEqual([]);
  });
});
