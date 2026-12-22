import { describe, expect, test } from 'vitest';
import { inkContent, smoothStroke } from './ink.ts';

describe('smoothing', () => {
  test('begins and ends where the pen did', () => {
    const { start, curves } = smoothStroke([
      [0, 0],
      [10, 0],
      [20, 10],
      [30, 10],
    ]);
    expect(start).toEqual([0, 0]);
    expect(curves.at(-1)?.slice(4)).toEqual([30, 10]);
  });

  test('has no corners: every curve goes on in the direction of the one before', () => {
    const { curves } = smoothStroke([
      [0, 0],
      [20, 0],
      [20, 20],
      [40, 20],
      [40, 40],
    ]);
    for (const [index, curve] of curves.entries()) {
      const next = curves[index + 1];
      if (next === undefined) break;
      const [, , bx, by, x, y] = curve;
      const [ax, ay] = next;
      const [before, after] = [Math.atan2(y - by, x - bx), Math.atan2(ay - y, ax - x)];
      expect(after).toBeCloseTo(before, 5);
    }
  });

  test('leaves out points that say nothing', () => {
    const still = Array.from({ length: 50 }, (_, index) => [index / 100, 0] as const);
    expect(smoothStroke([...still, [30, 0]]).curves.length).toBeLessThan(4);
  });

  test('a tap is a dot', () => {
    const { start, curves } = smoothStroke([[5, 5]]);
    expect(start).toEqual([5, 5]);
    expect(curves).toHaveLength(1);
    expect(curves[0]?.[4]).not.toBe(5);
  });
});

test('ink is cut to what was drawn, with room for the pen', () => {
  const content = inkContent(
    [
      [
        [100, 100],
        [150, 120],
      ],
      [[180, 90]],
    ],
    4,
    [0, 0, 1],
  );
  expect(content).toMatchObject({ type: 'strokes', color: [0, 0, 1] });
  expect(content?.size[0]).toBeCloseTo(84, 0);
  expect(content?.size[1]).toBeCloseTo(34, 0);
  expect(content?.strokes[0]).toMatchObject({ width: 4, start: [2, 12] });
  expect(inkContent([], 4, [0, 0, 1])).toBeUndefined();
});
