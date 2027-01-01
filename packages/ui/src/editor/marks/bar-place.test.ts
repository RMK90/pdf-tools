import { expect, test } from 'vitest';
import { placeBar } from './bar-place.ts';

const room = { width: 800, height: 600 };
const bar = { width: 300, height: 40 };
const word = (left: number, top: number, right = left + 50, bottom = top + 20) => ({
  ...{ left, top, right, bottom },
});
const isOver = ({ left, top }: { left: number; top: number }, one: ReturnType<typeof word>) =>
  left < one.right && left + bar.width > one.left && top < one.bottom && top + bar.height > one.top;

test('it stands under the last word, inside of the view', () => {
  expect(placeBar([word(300, 100)], bar, room)).toEqual({ left: 175, top: 128 });
  expect(placeBar([word(780, 100)], bar, room)?.left).toBe(room.width - bar.width - 8);
});

test('above the first word where there is no room below', () => {
  expect(placeBar([word(300, 560)], bar, room)).toEqual({ left: 175, top: 512 });
});

test('it covers no selected word, also in two columns', () => {
  // All of the left column, and the first line of the right one.
  const words = [
    ...Array.from({ length: 25 }, (_, line) => word(20, 20 + line * 22, 380)),
    word(420, 20, 500),
  ];
  const place = placeBar(words, bar, room);
  if (place === undefined) throw new Error('No place');
  expect(words.filter((one) => isOver(place, one))).toEqual([]);
});

test('with a finger it keeps to an edge of the view, away from the handles', () => {
  const finger = { space: 32, atEdge: true };
  expect(placeBar([word(300, 100)], bar, room, finger)).toEqual({ left: 250, top: 552 });
  expect(placeBar([word(300, 520)], bar, room, finger)).toEqual({ left: 250, top: 8 });
});

test('without any place it stands at the lower edge, and without words nowhere', () => {
  const everywhere = Array.from({ length: 30 }, (_, line) => word(0, line * 20, 800));
  expect(placeBar(everywhere, bar, room)?.top).toBe(552);
  expect(placeBar([], bar, room)).toBeUndefined();
});
