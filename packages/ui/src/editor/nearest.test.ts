import type { PlacedWord } from '@pdf-tools/pdf-core';
import { expect, test } from 'vitest';
import { nearestLetter } from './nearest.ts';

const word = (text: string, left: number, top: number, line: number, from = 0): PlacedWord => ({
  ...{ text, line, from },
  box: [left, top, left + text.length * 10, top + 10],
});
/** Two columns of two lines, as they are read. */
const words = [
  word('one', 0, 0, 0),
  word('two', 40, 0, 0),
  word('three', 0, 20, 1),
  word('four', 200, 0, 2),
  word('five', 200, 20, 3),
];

test('the letter under the pointer, at the side that is nearer', () => {
  expect(nearestLetter(words, 2, 5)).toEqual({ word: 0, at: 0 });
  expect(nearestLetter(words, 58, 5)).toEqual({ word: 1, at: 2 });
});

test('beside a line, it is the end of that line, also between two columns', () => {
  expect(nearestLetter(words, 90, 25)).toEqual({ word: 2, at: 5 });
  expect(nearestLetter(words, 180, 25)).toEqual({ word: 4, at: 0 });
  expect(nearestLetter(words, -50, 5)).toEqual({ word: 0, at: 0 });
});

test('below everything, it is in the last line of the column above', () => {
  expect(nearestLetter(words, 45, 300)).toEqual({ word: 2, at: 5 });
  expect(nearestLetter(words, 215, 300)).toEqual({ word: 4, at: 2 });
});

test('an Arabic word is counted from the right', () => {
  const arabic = [word('مرحبا', 0, 0, 0)];
  expect(nearestLetter(arabic, 48, 5)).toEqual({ word: 0, at: 0 });
  expect(nearestLetter(arabic, 1, 5)).toEqual({ word: 0, at: 5 });
});

test('there is none on a page without words', () => {
  expect(nearestLetter([], 1, 5)).toBeUndefined();
});
