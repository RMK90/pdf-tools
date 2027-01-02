import { describe, expect, test } from 'vitest';
import {
  CORNERS,
  edgeSpeed,
  growBox,
  heldByTwo,
  pinchBox,
  pressed,
  pullBox,
} from './placed-geometry.ts';

const page = { width: 600, height: 800 };
const box = { x: 200, y: 300, width: 120, height: 40 };
const right = ({ x, width }: typeof box) => x + width;
const bottom = ({ y, height }: typeof box) => y + height;

describe('a corner that is pulled', () => {
  test.each(CORNERS)('%s keeps the proportions, and the corner across from it stays', (corner) => {
    const [isLeft, isTop] = [corner.endsWith('left'), corner.startsWith('top')];
    const by = { x: isLeft ? -60 : 60, y: isTop ? -20 : 20 };
    const after = pullBox(box, corner, by, { page });
    expect(after).toMatchObject({ width: 180, height: 60 });
    expect(isLeft ? right(after) : after.x).toBe(isLeft ? 320 : 200);
    expect(isTop ? bottom(after) : after.y).toBe(isTop ? 340 : 300);
  });
  test('follows the hand along one side alone', () => {
    expect(pullBox(box, 'bottom-right', { x: 30, y: 0 }, { page }).width).toBe(150);
    expect(pullBox(box, 'bottom-right', { x: 0, y: 10 }, { page }).width).toBe(150);
  });
  test('stays on the page and large enough to hold', () => {
    const large = pullBox(box, 'top-left', { x: -5000, y: -5000 }, { page });
    expect(large.x).toBeGreaterThanOrEqual(0);
    expect(large.y).toBeGreaterThanOrEqual(0);
    expect(right(large)).toBe(320);
    expect(large.width / large.height).toBeCloseTo(3, 1);
    const small = pullBox(box, 'bottom-right', { x: -5000, y: -5000 }, { page });
    expect(small).toMatchObject({ x: 200, y: 300, width: 18, height: 6 });
  });
  test('of a code stops where a phone could no longer read it', () => {
    const code = { x: 100, y: 100, width: 80, height: 92 };
    const limits = { page, leastWidth: 36 };
    expect(pullBox(code, 'bottom-right', { x: -70, y: -90 }, limits).width).toBeCloseTo(36, 1);
  });
  test('of a shape changes both sides by themselves', () => {
    const after = pullBox(box, 'top-right', { x: 30, y: 15 }, { page, isFree: true });
    expect(after).toEqual({ x: 200, y: 315, width: 150, height: 25 });
  });
  test('at a side changes the width alone', () => {
    expect(pullBox(box, 'left', { x: -40, y: 99 }, { page })).toEqual({
      ...{ x: 160, y: 300, width: 160, height: 40 },
    });
    expect(pullBox(box, 'right', { x: -500, y: 0 }, { page })).toMatchObject({ x: 200, width: 24 });
  });
});

describe('two fingers', () => {
  const middle = { x: 260, y: 320 };
  test('make a thing larger around the place between them', () => {
    expect(pinchBox(box, { scale: 2, from: middle, to: middle }, { page })).toEqual({
      ...{ x: 140, y: 280, width: 240, height: 80 },
    });
  });
  test('carry it along', () => {
    const to = { x: 290, y: 400 };
    expect(pinchBox(box, { scale: 1, from: middle, to }, { page })).toEqual({
      ...{ x: 230, y: 380, width: 120, height: 40 },
    });
  });
  test('keep what lay between them there, wherever they are on it', () => {
    const from = { x: 200, y: 300 };
    const after = pinchBox(box, { scale: 1.5, from, to: from }, { page });
    expect(after).toEqual({ x: 200, y: 300, width: 180, height: 60 });
  });
  test('never push it off the page, nor make it larger than that', () => {
    const after = pinchBox(box, { scale: 50, from: middle, to: middle }, { page });
    expect(after).toEqual({ x: 0, y: 220, width: 600, height: 200 });
    const away = pinchBox(box, { scale: 1, from: middle, to: { x: 9000, y: -9000 } }, { page });
    expect(away).toMatchObject({ x: 480, y: 0 });
  });
  test('and the keys plus and minus leave its middle where it is', () => {
    const after = growBox(box, 1.1, { page });
    expect(after).toEqual({ x: 194, y: 298, width: 132, height: 44 });
    expect(growBox(after, 1 / 1.1, { page })).toEqual(box);
  });
});

describe('whose two fingers they are', () => {
  const view = { width: 390, height: 600 };
  const signature = { key: 1, box: { x: 100, y: 200, width: 130, height: 45 } };
  const image = { key: 2, box: { x: 0, y: 0, width: 390, height: 560 } };
  const at = (x: number, y: number) => ({ x, y });
  test('the chosen thing, if one of them is on it, or the middle between them', () => {
    expect(heldByTwo([signature], [at(110, 210), at(220, 400)], 1, view)).toBe(1);
    expect(heldByTwo([signature], [at(300, 30), at(220, 240)], 1, view)).toBe(1);
    // A hand is larger than most signatures.
    expect(heldByTwo([signature], [at(160, 160), at(170, 290)], 1, view)).toBe(1);
  });
  test('the page, beside it', () => {
    expect(heldByTwo([signature], [at(60, 400), at(200, 500)], 1, view)).toBeUndefined();
    expect(heldByTwo([signature], [at(160, 160), at(170, 290)], undefined, view)).toBeUndefined();
  });
  test('a thing that is not chosen, if both are on it and the page is more than that', () => {
    const both = [at(110, 210), at(220, 240)] as const;
    expect(heldByTwo([signature], both, undefined, view)).toBe(1);
    expect(heldByTwo([image], both, undefined, view)).toBeUndefined();
    expect(heldByTwo([image], both, 2, view)).toBe(2);
    expect(heldByTwo([image, signature], both, undefined, view)).toBe(1);
  });
  test('never a frame around something else', () => {
    const frame = { ...signature, isHollow: true };
    expect(heldByTwo([frame], [at(110, 210), at(220, 240)], undefined, view)).toBeUndefined();
  });
});

describe('what was pressed', () => {
  // Two ticks that stand close together, each with room around it for a finger.
  const first = { key: 1, box: { x: 100, y: 100, width: 14, height: 14 } };
  const second = { key: 2, box: { x: 124, y: 100, width: 14, height: 14 } };
  const both = [first, second];
  test('is what lies under the finger, and not the room around another thing', () => {
    expect(pressed(both, { x: 130, y: 107 }, { key: 1 })).toEqual({ key: 2 });
    expect(pressed(both, { x: 107, y: 107 }, { key: 2 })).toEqual({ key: 1 });
  });
  test('or else what is nearest', () => {
    expect(pressed(both, { x: 117, y: 120 }, { key: 2 })).toEqual({ key: 1 });
    expect(pressed(both, { x: 121, y: 120 }, { key: 1 })).toEqual({ key: 2 });
  });
  test('is a corner only where no other thing lies, or right on it', () => {
    const corner = { key: 1, handle: 'bottom-right' } as const;
    expect(pressed(both, { x: 136, y: 110 }, corner)).toEqual({ key: 2 });
    expect(pressed(both, { x: 118, y: 116 }, corner)).toEqual(corner);
    expect(pressed([first], { x: 136, y: 130 }, corner)).toEqual(corner);
  });
  test('is the thing itself, also where another lies near', () => {
    expect(pressed(both, { x: 113, y: 107 }, { key: 1 })).toEqual({ key: 1 });
  });
});

describe('scrolling at the edge', () => {
  test('the faster, the nearer', () => {
    const speeds = [300, 560, 580, 600, 640].map((at) => edgeSpeed(at, 200, 0, 600));
    expect(speeds[0]).toBe(0);
    expect(speeds).toEqual([...speeds].sort((one, other) => one - other));
    expect(speeds[3]).toBe(speeds[4]);
    expect(edgeSpeed(5, 200, 0, 600)).toBeLessThan(-500);
  });
  test('not where something was taken hold of near the edge', () => {
    expect(edgeSpeed(590, 590, 0, 600)).toBe(0);
    expect(edgeSpeed(580, 590, 0, 600)).toBe(0);
    expect(edgeSpeed(20, 20, 0, 600)).toBe(0);
  });
});
