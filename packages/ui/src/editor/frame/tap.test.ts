import { expect, it } from 'vitest';
import { columnAt, isSecond, isTap } from './tap.ts';

it('tells a tap from a drag and from a finger that is held', () => {
  const down = { x: 10, y: 10, when: 0 };
  expect(isTap(down, { x: 12, y: 11, when: 90 })).toBe(true);
  expect(isTap(down, { x: 40, y: 11, when: 90 })).toBe(false);
  expect(isTap(down, { x: 10, y: 10, when: 600 })).toBe(false);
});

it('takes two taps at one place for a double tap', () => {
  const first = { x: 10, y: 10, when: 0 };
  expect(isSecond(first, { x: 20, y: 14, when: 200 })).toBe(true);
  expect(isSecond(first, { x: 200, y: 14, when: 200 })).toBe(false);
  expect(isSecond(first, { x: 10, y: 10, when: 900 })).toBe(false);
  expect(isSecond(undefined, first)).toBe(false);
});

const line = (from: number, to: number, top = 0.5) => ({ from, to, top, bottom: top + 0.01 });

it('finds the column that was tapped', () => {
  const words = [line(0.1, 0.25), line(0.26, 0.45), line(0.55, 0.7), line(0.71, 0.9)];
  expect(columnAt(words, 0.3, 0.5)).toEqual({ from: 0.1, to: 0.45 });
  expect(columnAt(words, 0.8, 0.5)).toEqual({ from: 0.55, to: 0.9 });
});

it('is never narrower than can be looked at, and stays on the page', () => {
  const small = columnAt([line(0.02, 0.05)], 0.03, 0.5);
  expect(small.to - small.from).toBeCloseTo(0.3);
  expect(small.from).toBeGreaterThanOrEqual(0);
  const edge = columnAt([], 0.99, 0.5);
  expect(edge.to).toBe(1);
  expect(edge.from).toBeCloseTo(0.7);
});
