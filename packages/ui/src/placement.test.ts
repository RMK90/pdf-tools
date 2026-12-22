import { describe, expect, test } from 'vitest';
import { firstPlace, moveBox, scaleBox } from './placement.ts';

const page = { width: 600, height: 800 };
const box = { x: 100, y: 100, width: 100, height: 50 };

describe('moving', () => {
  test('by any amount inside the page', () => {
    expect(moveBox(box, { x: -30, y: 12 }, page)).toEqual({ ...box, x: 70, y: 112 });
  });
  test('not beyond an edge', () => {
    expect(moveBox(box, { x: -500, y: 5000 }, page)).toEqual({ ...box, x: 0, y: 750 });
    expect(moveBox(box, { x: 5000, y: -500 }, page)).toEqual({ ...box, x: 500, y: 0 });
  });
});

describe('scaling', () => {
  test('keeps the proportions and the top left corner', () => {
    expect(scaleBox(box, 200, page)).toEqual({ x: 100, y: 100, width: 200, height: 100 });
  });
  test('stops at the edges of the page', () => {
    expect(scaleBox(box, 5000, page)).toEqual({ x: 100, y: 100, width: 500, height: 250 });
    const low = { x: 0, y: 700, width: 100, height: 50 };
    expect(scaleBox(low, 5000, page)).toEqual({ x: 0, y: 700, width: 200, height: 100 });
  });
  test('stays large enough to see and to take hold of', () => {
    expect(scaleBox(box, 1, page).width).toBe(16);
    // The shorter side counts for something wide.
    const wide = { x: 0, y: 0, width: 400, height: 20 };
    expect(scaleBox(wide, 1, page)).toEqual({ x: 0, y: 0, width: 120, height: 6 });
  });
});

describe('the first place', () => {
  test('in the middle of the page, a third of its width', () => {
    expect(firstPlace([300, 100], page, [])).toEqual({
      x: 200,
      y: 366.7,
      width: 200,
      height: 66.7,
    });
  });
  test('no taller than a quarter of the page', () => {
    expect(firstPlace([100, 400], page, [])).toMatchObject({ width: 50, height: 200 });
  });
  test('in a size of its own when it has one', () => {
    expect(firstPlace([60, 19.2], page, [], true)).toMatchObject({ width: 60, height: 19.2 });
    // Unless it would not fit.
    expect(firstPlace([1200, 100], page, [], true)).toMatchObject({ width: 600, height: 50 });
  });
  test('beside another in the same place', () => {
    const first = firstPlace([300, 100], page, []);
    const second = firstPlace([300, 100], page, [first]);
    expect(second.x).toBeGreaterThan(first.x);
    expect(second.y).toBeGreaterThan(first.y);
    expect(firstPlace([300, 100], page, [first, second]).x).toBeGreaterThan(second.x);
  });
});
