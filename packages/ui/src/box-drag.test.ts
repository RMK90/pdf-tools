import { describe, expect, test } from 'vitest';
import { dragBox, GRIPS, pinchWithin, type Hold } from './box-drag.ts';

const area = { width: 1000, height: 800 };
const start = { x: 200, y: 100, width: 400, height: 300 };
/** The pointer goes from one place to another, by this much. */
const dragged = (hold: Hold, x: number, y: number, more = {}) =>
  dragBox({
    hold,
    start,
    from: { x: 500, y: 300 },
    to: { x: 500 + x, y: 300 + y },
    area,
    least: 10,
    ...more,
  });

describe('without a shape to keep', () => {
  test.each<[Hold, object]>([
    ['top-left', { x: 230, y: 120, width: 370, height: 280 }],
    ['top', { x: 200, y: 120, width: 400, height: 280 }],
    ['top-right', { x: 200, y: 120, width: 430, height: 280 }],
    ['left', { x: 230, y: 100, width: 370, height: 300 }],
    ['right', { x: 200, y: 100, width: 430, height: 300 }],
    ['bottom-left', { x: 230, y: 100, width: 370, height: 320 }],
    ['bottom', { x: 200, y: 100, width: 400, height: 320 }],
    ['bottom-right', { x: 200, y: 100, width: 430, height: 320 }],
    ['move', { x: 230, y: 120, width: 400, height: 300 }],
    ['draw', { x: 500, y: 300, width: 30, height: 20 }],
  ])('%s goes as far as the pointer', (hold, box) => {
    expect(dragged(hold, 30, 20)).toEqual(box);
  });

  test.each(GRIPS)('%s never leaves the area, and never passes the other side', (grip) => {
    for (const [x, y] of [
      [9000, 9000],
      [-9000, -9000],
      [9000, -9000],
      [-9000, 9000],
    ] as const) {
      const box = dragged(grip, x, y);
      if (box === undefined) throw new Error('No box');
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(area.width);
      expect(box.y + box.height).toBeLessThanOrEqual(area.height);
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(10);
    }
  });

  test('a box that is moved stops at the edge and keeps its size', () => {
    expect(dragged('move', 9000, -9000)).toEqual({ ...start, x: 600, y: 0 });
  });

  test('a new box is drawn in any direction, and stays inside', () => {
    expect(dragged('draw', -100, -50)).toEqual({ x: 400, y: 250, width: 100, height: 50 });
    expect(dragged('draw', 9000, 9000)).toEqual({ x: 500, y: 300, width: 500, height: 500 });
  });

  test('a press that hardly moved draws nothing', () => {
    expect(dragged('draw', 4, 3)).toBeUndefined();
  });

  test('a new box is there at once, also when it is drawn along a line', () => {
    expect(dragged('draw', 40, 0)).toEqual({ x: 500, y: 300, width: 40, height: 10 });
    expect(dragged('draw', 40, -3)).toEqual({ x: 500, y: 290, width: 40, height: 10 });
    expect(dragged('draw', -2, 6)).toEqual({ x: 490, y: 300, width: 10, height: 10 });
    // At the edge there is no room on that side.
    const corner = { from: { x: 500, y: 800 }, to: { x: 540, y: 800 } };
    expect(dragged('draw', 0, 0, corner)).toEqual({ x: 500, y: 790, width: 40, height: 10 });
  });

  test('ends on whole pixels if asked', () => {
    expect(dragged('bottom-right', 10.4, 0.6, { isWhole: true })).toEqual({
      ...start,
      width: 410,
      height: 301,
    });
    expect(dragged('draw', 33.4, 20.6, { isWhole: true })).toEqual({
      x: 500,
      y: 300,
      width: 33,
      height: 21,
    });
  });
});

describe('with a shape to keep', () => {
  const square = { start: { x: 200, y: 100, width: 300, height: 300 }, ratio: 1 };

  test('a corner keeps the one across from it', () => {
    expect(dragged('bottom-right', 50, 10, square)).toEqual({
      x: 200,
      y: 100,
      width: 350,
      height: 350,
    });
    expect(dragged('top-left', 50, 50, square)).toEqual({
      x: 250,
      y: 150,
      width: 250,
      height: 250,
    });
  });

  test('a corner stops where there is no more room, and does not lose the shape', () => {
    expect(dragged('top-right', 900, -900, square)).toEqual({
      x: 200,
      y: 0,
      width: 400,
      height: 400,
    });
  });

  test('an edge keeps the middle of the box, as far as there is room', () => {
    expect(dragged('right', 100, 0, square)).toEqual({ x: 200, y: 50, width: 400, height: 400 });
    expect(dragged('right', 300, 0, square)).toEqual({ x: 200, y: 0, width: 600, height: 600 });
    expect(dragged('top', 0, 100, square)).toEqual({ x: 250, y: 200, width: 200, height: 200 });
  });

  test('a new box has the shape at once', () => {
    expect(dragged('draw', 50, 10, { ratio: 2 })).toEqual({
      x: 500,
      y: 300,
      width: 50,
      height: 25,
    });
    expect(dragged('draw', -10, -50, { ratio: 2 })).toEqual({
      x: 400,
      y: 250,
      width: 100,
      height: 50,
    });
  });
});

describe('with two fingers', () => {
  const middle = { x: 400, y: 250 };
  const pinched = (scale: number, to = middle, more = {}) =>
    pinchWithin(start, { scale, from: middle, to }, { area, least: 10, ...more });

  test('it grows around the middle between them, and keeps its proportions', () => {
    expect(pinched(1.5)).toEqual({ x: 100, y: 25, width: 600, height: 450 });
    expect(pinched(0.5)).toEqual({ x: 300, y: 175, width: 200, height: 150 });
  });

  test('it goes along with them', () => {
    expect(pinched(1, { x: 430, y: 240 })).toEqual({ ...start, x: 230, y: 90 });
  });

  test('it stays in the area, and never gets thinner than it may', () => {
    expect(pinched(9)).toEqual({ x: 0, y: 0, width: 1000, height: 750 });
    expect(pinched(0.001)).toMatchObject({ height: 10 });
    expect(pinched(1, { x: 2000, y: 2000 })).toEqual({ ...start, x: 600, y: 500 });
  });

  test('of a picture it begins and ends on whole numbers', () => {
    const box = pinched(0.777, middle, { isWhole: true });
    for (const side of Object.values(box)) expect(Number.isInteger(side)).toBe(true);
  });
});
