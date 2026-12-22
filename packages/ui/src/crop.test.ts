import { describe, expect, test } from 'vitest';
import { boxToMargins, cropProblem, marginBox } from './crop.ts';

const MM = 72 / 25.4;
const page = { width: 400, height: 600 };
const none = { top: 0, right: 0, bottom: 0, left: 0 };

describe('margins', () => {
  test('are taken off each side', () => {
    const box = marginBox(page, { top: 10, right: 20, bottom: 30, left: 40 });
    for (const [at, value] of [40 * MM, 10 * MM, 400 - 60 * MM, 600 - 40 * MM].entries()) {
      expect(box?.[at]).toBeCloseTo(value, 5);
    }
  });
  test('that leave nothing give no box', () => {
    expect(marginBox(page, { ...none, left: 100, right: 100 })).toBeUndefined();
  });
  test('come from a drawn box, and give it again', () => {
    const margins = boxToMargins({ x: 50, y: 60, width: 200, height: 300 }, page);
    const box = marginBox(page, margins);
    // Rounded to a tenth of a millimetre, for the fields.
    for (const [at, value] of [50, 60, 200, 300].entries()) {
      expect(Math.abs((box?.[at] ?? 0) - value)).toBeLessThan(0.4);
    }
    expect(margins.top * 10).toBeCloseTo(Math.round(margins.top * 10), 6);
  });
});

describe('what is missing', () => {
  const shapes = [page, { width: 60, height: 60 }];
  const margins = (left: number) => ({ how: 'margins', ...none, left });
  test('a margin', () => {
    expect(cropProblem(margins(0), shapes, [0, 1])).toBe('crop.needsSome');
    expect(cropProblem(margins(5), shapes, [0, 1])).toBeUndefined();
  });
  test('something left of every page that is cropped', () => {
    expect(cropProblem(margins(50), shapes, [0, 1])).toBe('crop.nothingLeft');
    expect(cropProblem(margins(50), shapes, [0])).toBeUndefined();
  });
  test('nothing, when the content decides', () => {
    expect(cropProblem({ ...margins(0), how: 'trim' }, shapes, [0])).toBeUndefined();
  });
});
