import { describe, expect, test } from 'vitest';
import { firstPlace, freePlace, moveBox, overlap, scaleBox, type Box } from './placement.ts';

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
    expect(firstPlace([300, 100], page, { taken: [] })).toEqual({
      x: 200,
      y: 366.7,
      width: 200,
      height: 66.7,
    });
  });
  test('no taller than a quarter of the page', () => {
    expect(firstPlace([100, 400], page, { taken: [] })).toMatchObject({ width: 50, height: 200 });
  });
  test('in a size of its own when it has one', () => {
    expect(firstPlace([60, 19.2], page, { taken: [] }, true)).toMatchObject({
      width: 60,
      height: 19.2,
    });
    // Unless it would not fit.
    expect(firstPlace([1200, 100], page, { taken: [] }, true)).toMatchObject({
      width: 600,
      height: 50,
    });
  });
  test('free of another that is there', () => {
    const first = firstPlace([300, 100], page, { taken: [] });
    const second = firstPlace([300, 100], page, { taken: [first] });
    const third = firstPlace([300, 100], page, { taken: [first, second] });
    expect(overlap(first, second) || overlap(first, third) || overlap(second, third)).toBe(false);
    // Near it, so that it is seen at once.
    expect(second).toMatchObject({ x: first.x, width: 200 });
    expect(second.y - first.y).toBeLessThan(100);
  });
});

describe('a free place', () => {
  const view = { x: 0, y: 300, width: 600, height: 300 };
  const stamp = { x: 250, y: 430, width: 100, height: 40 };

  test('is the middle of what is in view, as long as nothing is there', () => {
    expect(freePlace(stamp, page, { taken: [], view })).toEqual(stamp);
    expect(freePlace({ ...stamp, y: 10 }, page, { taken: [], view }).y).toBe(300);
  });
  test('stays in view, whatever else is on the page', () => {
    const taken: Box[] = [];
    for (let nth = 0; nth < 12; nth++) {
      const box = freePlace(stamp, page, { taken, view });
      expect(taken.some((one) => overlap(one, box))).toBe(false);
      expect(box.y).toBeGreaterThanOrEqual(view.y);
      expect(box.y + box.height).toBeLessThanOrEqual(view.y + view.height);
      taken.push(box);
    }
  });
  test('on a full page is beside the last one, and never exactly over one', () => {
    const full = { x: 0, y: 0, width: 600, height: 800 };
    const taken: Box[] = [full, { ...stamp, x: 480, y: 560 }];
    for (let nth = 0; nth < 30; nth++) {
      const box = freePlace(stamp, page, { taken, view });
      const last = taken.at(-1) ?? full;
      expect(Math.hypot(box.x - last.x, box.y - last.y)).toBeLessThan(120);
      for (const one of taken)
        expect(Math.max(Math.abs(one.x - box.x), Math.abs(one.y - box.y))).toBeGreaterThan(4);
      taken.push(box);
    }
  });
  test('may be inside of a frame, if all else is taken', () => {
    const frame = { x: 10, y: 10, width: 580, height: 780 };
    const box = freePlace(stamp, page, {
      taken: [{ ...stamp, width: 120 }],
      around: [frame],
      view,
    });
    expect(overlap(box, { ...stamp, width: 120 })).toBe(false);
    // Another frame of the same size still goes beside it.
    expect(freePlace(stamp, page, { taken: [], around: [stamp], view })).not.toEqual(stamp);
  });
  test('of something larger than the view is its middle', () => {
    const large = { x: 100, y: 0, width: 400, height: 500 };
    expect(freePlace(large, page, { taken: [], view }).y).toBe(200);
  });
});
