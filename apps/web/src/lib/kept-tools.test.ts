import { beforeEach, expect, test } from 'vitest';
import { addRecent, favourites, forgetRecent, recent, toggleFavourite } from './kept-tools.ts';

const kept = new Map<string, string>();
const storage = {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => void kept.set(key, value),
  removeItem: (key: string) => void kept.delete(key),
};
beforeEach(() => {
  kept.clear();
});

test('a favourite is added at the end and taken out again, leaving nothing behind', () => {
  toggleFavourite(storage, 'merge');
  toggleFavourite(storage, 'split');
  expect(favourites(storage)).toEqual(['merge', 'split']);
  toggleFavourite(storage, 'merge');
  toggleFavourite(storage, 'split');
  expect([...kept]).toEqual([]);
});

test('the last four tools are kept, the latest first and each once', () => {
  for (const id of ['a', 'b', 'c', 'd', 'e', 'b']) addRecent(storage, id);
  expect(recent(storage)).toEqual(['b', 'e', 'd', 'c']);
  forgetRecent(storage);
  expect([...kept]).toEqual([]);
});

test('a favourite is not among the recent ones as well', () => {
  addRecent(storage, 'a');
  addRecent(storage, 'b');
  toggleFavourite(storage, 'a');
  expect(recent(storage)).toEqual(['b']);
});

test.each(['{', '{"a":1}', 'null', '[1, "<b>", "ok"]'])('reads %s without harm', (value) => {
  kept.set('favourites', value);
  expect(favourites(storage)).toEqual(value.includes('ok') ? ['ok'] : []);
});

test('a browser that refuses to keep anything changes nothing', () => {
  const refuses = () => {
    throw new Error('SecurityError');
  };
  const closed = { getItem: refuses, setItem: refuses, removeItem: refuses };
  toggleFavourite(closed, 'a');
  addRecent(closed, 'a');
  expect(favourites(closed)).toEqual([]);
});
