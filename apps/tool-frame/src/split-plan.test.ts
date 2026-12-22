import { expect, test } from 'vitest';
import { partSuffix, splitGroups } from './split-plan.ts';

const pages = (count: number, rangeText = '', chapters: number[] = []) => ({
  count,
  rangeText,
  chapters,
});

test('by ranges: one part per range, in the order typed', () => {
  expect(splitGroups({ mode: 'ranges', every: 2 }, pages(9, '4-5, 1-2, ٩'))).toEqual([
    [3, 4],
    [0, 1],
    [8],
  ]);
});

test('every few pages: the last part has what is left', () => {
  expect(splitGroups({ mode: 'every', every: 4 }, pages(10))).toEqual([
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [8, 9],
  ]);
});

test('at bookmarks: pages before the first one are a part of their own', () => {
  expect(splitGroups({ mode: 'bookmarks', every: 2 }, pages(6, '', [2, 4]))).toEqual([
    [0, 1],
    [2, 3],
    [4, 5],
  ]);
  expect(splitGroups({ mode: 'bookmarks', every: 2 }, pages(3, '', [0]))).toEqual([[0, 1, 2]]);
});

test('one part per page', () => {
  expect(splitGroups({ mode: 'pages', every: 2 }, pages(3))).toEqual([[0], [1], [2]]);
});

test('ranges that cannot be read are refused, not guessed', () => {
  expect(() => splitGroups({ mode: 'ranges', every: 2 }, pages(3, '5'))).toThrow();
});

test('names a part by its pages, counted from 1', () => {
  expect(partSuffix([0, 1, 2])).toBe('-pages-1-3.pdf');
  expect(partSuffix([4])).toBe('-page-5.pdf');
});
