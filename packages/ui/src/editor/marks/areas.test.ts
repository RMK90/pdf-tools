import type { PlacedWord } from '@pdf-tools/pdf-core';
import { expect, test } from 'vitest';
import { areasOf } from './areas.ts';

const word = (
  text: string,
  from: number,
  line: number,
  box: PlacedWord['box'],
  turn?: number,
): PlacedWord => ({ text, from, line, box, ...(turn === undefined ? {} : { turn }) });

test('one area for each line, from the first selected letter to the last', () => {
  const words = [
    word('abcd', 0, 0, [0, 0, 40, 10]),
    word('efgh', 5, 0, [45, 1, 85, 10]),
    word('ijkl', 10, 1, [0, 20, 40, 30]),
  ];
  expect(areasOf(words, [2, 12])).toEqual([
    { x: 20, y: 0, width: 65, height: 10 },
    { x: 0, y: 20, width: 20, height: 10 },
  ]);
  expect(areasOf(words, [4, 5])).toEqual([]);
});

test('cells of a row that stand apart have an area each', () => {
  const words = [word('ab', 0, 0, [0, 0, 20, 10]), word('cd', 3, 0, [60, 0, 80, 10])];
  expect(areasOf(words, [0, 5])).toHaveLength(2);
});

test('the letters of an Arabic word count from the right', () => {
  const words = [word('سلام', 0, 0, [60, 0, 100, 10]), word('لكم', 5, 0, [25, 0, 55, 10])];
  expect(areasOf(words, [2, 6])).toEqual([{ x: 45, y: 0, width: 35, height: 10 }]);
});

test('words that run up or down the page are measured along their line', () => {
  const up = [word('abcd', 0, 0, [0, 60, 10, 100], -90), word('ef', 5, 0, [0, 30, 10, 55], -90)];
  expect(areasOf(up, [2, 6])).toEqual([{ x: 0, y: 42.5, width: 10, height: 37.5, turn: -90 }]);
  const down = [word('abcd', 0, 0, [0, 0, 10, 40], 90)];
  expect(areasOf(down, [1, 2])).toEqual([{ x: 0, y: 10, width: 10, height: 10, turn: 90 }]);
});
