import { expect, test } from 'vitest';
import { UniqueNames } from './names.ts';

const claimAll = (...files: string[][]) => {
  const names = new UniqueNames(files.flat());
  return files.map((file) => [...names.claim(file).values()]);
};

test('the first file keeps its names, later ones get the lowest free number', () => {
  expect(claimAll(['a', 'b'], ['a'], ['a', 'c'])).toEqual([['a', 'b'], ['a_2'], ['a_3', 'c']]);
});

test('a new name never hits one that any file uses itself', () => {
  expect(claimAll(['a'], ['a', 'a_2'], ['a_3'])).toEqual([['a'], ['a_4', 'a_2'], ['a_3']]);
});

test('equal names within one file stay equal', () => {
  expect(claimAll(['a'], ['a', 'a'])).toEqual([['a'], ['a_2']]);
});
