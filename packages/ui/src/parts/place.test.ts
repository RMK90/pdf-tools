import { expect, test } from 'vitest';
import { isInRoom, keyboardHeight, placeBeside, shownIn, type Wish } from './place.ts';

const room = { left: 0, top: 0, right: 400, bottom: 800 };
const size = { width: 200, height: 48 };
const wish: Wish = { gap: 12, edge: 8, side: 'above', align: 'middle', isRtl: false };
const box = (left: number, top: number, width = 100, height = 60) => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});

test('a bar stands above its thing, in the middle', () => {
  expect(placeBeside(box(150, 300), size, room, wish)).toEqual({
    left: 100,
    top: 240,
    side: 'above',
  });
});

test('it goes below where there is no room above, and never out of the room', () => {
  expect(placeBeside(box(0, 20), size, room, wish)).toEqual({ left: 8, top: 92, side: 'below' });
  expect(placeBeside(box(390, 300), size, room, wish).left).toBe(192);
});

test('it stays in sight over a thing that fills the room', () => {
  expect(placeBeside(box(0, -100, 400, 1000), size, room, wish)).toEqual({
    left: 100,
    top: 744,
    side: 'over',
  });
});

test('a menu begins where its button begins, in both directions', () => {
  const menu = { ...wish, side: 'below', align: 'start' } as const;
  expect(placeBeside(box(150, 300), size, room, menu).left).toBe(150);
  expect(placeBeside(box(150, 300), size, room, { ...menu, isRtl: true }).left).toBe(50);
  expect(placeBeside(box(150, 300), size, room, { ...menu, align: 'end' }).left).toBe(50);
});

test('something wider than the room begins at its edge', () => {
  expect(placeBeside(box(0, 300), { width: 500, height: 48 }, room, wish).left).toBe(8);
});

test('knows what is out of sight', () => {
  expect(isInRoom(box(0, 790), room)).toBe(true);
  expect(isInRoom(box(0, 801), room)).toBe(false);
  expect(isInRoom(box(0, -60), room)).toBe(false);
});

test('a row that is too narrow puts its last things away, and keeps what has to stay', () => {
  const widths = [100, 44, 44, 44, 44];
  const none = widths.map(() => false);
  const sizes = { gap: 4, more: 44 };
  expect(shownIn(widths, none, { room: 292, ...sizes })).toEqual([true, true, true, true, true]);
  // One pixel less, and two go, since the button that holds them needs room as well.
  expect(shownIn(widths, none, { room: 291, ...sizes })).toEqual([true, true, true, false, false]);
  expect(shownIn(widths, [false, false, false, false, true], { room: 291, ...sizes })).toEqual([
    true,
    true,
    false,
    false,
    true,
  ]);
});

test('knows the keyboard of a phone from the bar of its browser and from a page that is zoomed', () => {
  const seen = { height: 500, offsetTop: 0, scale: 1 };
  expect(keyboardHeight(844, seen)).toBe(344);
  expect(keyboardHeight(844, { ...seen, offsetTop: 100 })).toBe(244);
  expect(keyboardHeight(844, { ...seen, height: 780 })).toBe(0);
  expect(keyboardHeight(844, { ...seen, scale: 1.7 })).toBe(0);
  expect(keyboardHeight(844, undefined)).toBe(0);
});
