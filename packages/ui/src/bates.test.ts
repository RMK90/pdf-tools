import { expect, test } from 'vitest';
import { batesFirsts, batesNumber } from './bates.ts';

const options = { prefix: '', suffix: '', start: 1, length: 6, digits: 'western' };

test('a number has text around it and zeros in front', () => {
  expect(batesNumber(options, 7)).toBe('000007');
  expect(batesNumber({ ...options, prefix: 'ABC-', suffix: '-X' }, 42)).toBe('ABC-000042-X');
  expect(batesNumber({ ...options, prefix: 'Exhibit A ', length: 1 }, 42)).toBe('Exhibit A 42');
});

test('only the number is written in other digits, not the text around it', () => {
  const arabic = { ...options, prefix: 'ق2-', digits: 'arabic', length: 3 };
  expect(batesNumber(arabic, 15)).toBe('ق2-٠١٥');
});

test('a number with more digits than asked for is never cut', () => {
  expect(batesNumber({ ...options, length: 3 }, 1000)).toBe('1000');
});

test('no spaces are left at the ends', () => {
  expect(batesNumber({ ...options, prefix: ' A ', suffix: '  ', length: 1 }, 5)).toBe('A 5');
});

test('the files go on where the one before them ended, in the order of the list', () => {
  expect(batesFirsts(100, [3, 1, 5])).toEqual([100, 103, 104]);
});

test('nothing is said about files after one whose pages are not known yet', () => {
  expect(batesFirsts(1, [3, undefined, 5])).toEqual([1, 4, undefined]);
});
