import { expect, test } from 'vitest';
import { clampZoom, scrollFor, stepZoom } from './viewer-zoom.ts';

test('steps up and down, and stays at the ends', () => {
  expect(stepZoom(1, 1)).toBe(1.5);
  expect(stepZoom(1, -1)).toBe(0.75);
  expect(stepZoom(6, 1)).toBe(6);
  expect(stepZoom(0.5, -1)).toBe(0.5);
});

test('goes on from a size that two fingers have left', () => {
  expect(stepZoom(1.7, 1)).toBe(2);
  expect(stepZoom(1.7, -1)).toBe(1.5);
  // As good as a step already.
  expect(stepZoom(1.999, 1)).toBe(3);
});

test('never gets out of its range', () => {
  expect(clampZoom(100)).toBe(6);
  expect(clampZoom(0.01)).toBe(0.5);
  expect(clampZoom(NaN)).toBe(1);
});

test('what lies under the fingers stays there', () => {
  // The page was made twice as large from its corner, and its middle was held.
  const by = scrollFor(
    { x: 0, y: 0, width: 400, height: 800 },
    { x: 0.5, y: 0.5 },
    { x: 100, y: 200 },
  );
  expect(by).toEqual({ x: 100, y: 200 });
});
