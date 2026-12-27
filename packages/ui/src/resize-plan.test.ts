import { describe, expect, test } from 'vitest';
import { resizeOf } from './resize-plan.ts';

const own = { width: 1200, height: 800 };
const asked = (width: number, height: number, fit = 'fit') => resizeOf({ width, height, fit }, own);

describe('what the fields of a size ask for', () => {
  test('nothing, or the size it has, keeps the picture as it is', () => {
    expect(asked(0, 0)).toEqual({ type: 'keep' });
    expect(asked(1200, 0)).toEqual({ type: 'keep' });
    expect(asked(1200, 800)).toEqual({ type: 'keep' });
  });

  test('of one side, the other follows', () => {
    expect(asked(300, 0)).toEqual({ type: 'crop', width: 300, height: 200 });
    expect(asked(0, 400)).toEqual({ type: 'crop', width: 600, height: 400 });
    expect(asked(1, 0)).toEqual({ type: 'crop', width: 1, height: 1 });
  });

  test('the side that follows stays within the limit too', () => {
    expect(resizeOf({ width: 5000, height: 0 }, { width: 100, height: 400 })).toEqual({
      type: 'crop',
      width: 2500,
      height: 10_000,
    });
  });

  test('both are exact, in the way chosen', () => {
    expect(asked(480, 640)).toEqual({ type: 'fit', width: 480, height: 640 });
    expect(asked(480, 640, 'crop')).toEqual({ type: 'crop', width: 480, height: 640 });
  });
});
