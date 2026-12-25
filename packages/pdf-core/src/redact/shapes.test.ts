import { expect, test } from 'vitest';
import { latin } from './content.ts';
import { cutShapes, type Area } from './shapes.ts';

const cut = (content: string, ...areas: Area[]) =>
  latin(
    cutShapes(
      Uint8Array.from(content, (sign) => sign.charCodeAt(0)),
      areas,
    ),
  );
/** The rectangles that are filled, and whether a place is in one. */
const isFilled = (content: string, x: number, y: number) =>
  [...content.matchAll(/(\S+) (\S+) (\S+) (\S+) re f/g)].some(([, ...sides]) => {
    const [left = 0, bottom = 0, width = 0, height = 0] = sides.map(Number);
    return x > left && x < left + width && y > bottom && y < bottom + height;
  });
const area: Area = [40, 40, 60, 60];

test('a rectangle is left around the area, and no piece touches it', () => {
  const content = cut('1 0 0 rg 0 0 100 100 re f', area);
  expect(content).toMatch(/^1 0 0 rg /);
  for (const [x, y] of [
    [1, 1],
    [50, 20],
    [50, 80],
    [20, 50],
    [80, 50],
    [99, 99],
  ] as const)
    expect(isFilled(content, x, y), `${String(x)} ${String(y)}`).toBe(true);
  for (const [x, y] of [
    [40, 40],
    [50, 50],
    [60, 60],
  ] as const)
    expect(isFilled(content, x, y)).toBe(false);
});

test('shapes away from the area, and other shapes, stay as they are', () => {
  for (const content of ['0 0 30 30 re f', '0 0 m 100 100 l S', '10 10 m 90 20 l 50 90 l h f'])
    expect(cut(content, area)).toBe(content);
});

test('holes stay holes, by either rule', () => {
  const frame = '0 0 100 100 re 30 30 40 40 re f*';
  const content = cut(frame, [0, 45, 35, 55]);
  expect(isFilled(content, 50, 50)).toBe(false);
  expect(isFilled(content, 80, 50)).toBe(true);
  expect(isFilled(content, 10, 50)).toBe(false);
  expect(isFilled(cut('0 0 100 100 re 30 30 40 40 re f', [0, 45, 5, 55]), 50, 50)).toBe(true);
});

test('lines are cut at the area, and lines of a frame one by one', () => {
  expect(cut('2 w 0 50 m 100 50 l S', area)).toMatch(
    /^2 w 0 50 m 38\.\d+ 50 l S 61\.\d+ 50 m 100 50 l S\s*$/,
  );
  const frame = cut('1 w 0 0 50 50 re S', area);
  expect(frame.match(/ l S/g)).toHaveLength(4);
  expect(frame).not.toMatch(/ 50 m 50 50 l/);
});

test('follows how the content moves and scales, and gives up on what is askew', () => {
  const moved = cut('q 2 0 0 2 10 10 cm 0 0 40 40 re f Q', area);
  // The area is from 15 to 25 there.
  expect(isFilled(moved, 20, 20)).toBe(false);
  expect(isFilled(moved, 5, 5)).toBe(true);
  expect(moved.trim()).toMatch(/Q$/);
  const askew = 'q .7 .7 -.7 .7 0 0 cm 0 0 90 90 re f Q';
  expect(cut(askew, area)).toBe(askew);
});

test('a shape that also limits what follows stays, since the limit is needed', () => {
  const content = '0 0 100 100 re W n 0 0 10 10 re f';
  expect(cut(content, area)).toBe(content);
});
