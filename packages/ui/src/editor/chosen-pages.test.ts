import { expect, test } from 'vitest';
import type { PageItem } from '../pages.ts';
import {
  allPages,
  chosenOf,
  extendTo,
  nonePages,
  onlyPage,
  rangeOf,
  togglePage,
  typePages,
} from './chosen-pages.ts';

const items = (...pages: readonly number[]): readonly PageItem[] =>
  pages.map((page) => ({ page, rotation: 0 }));

test('typed places choose the pages that stand there', () => {
  const now = items(2, 0, 5, 1);
  const chosen = typePages(nonePages, now, '1, 3-');
  expect(chosenOf(chosen, now)).toEqual([2, 5, 1]);
  expect(rangeOf(chosen, now).rangeText).toBe('1, 3-');
});

test('a chosen page stays chosen wherever it goes, and the field follows', () => {
  const before = items(0, 1, 2);
  const chosen = typePages(nonePages, before, '1');
  const after = items(1, 2, 0);
  expect(chosenOf(chosen, after)).toEqual([0]);
  expect(rangeOf(chosen, after).rangeText).toBe('3');
  // It was deleted.
  expect(chosenOf(chosen, items(1, 2))).toEqual([]);
});

test('a click adds a page or takes it away', () => {
  const now = items(0, 1, 2);
  const two = togglePage(togglePage(nonePages, 2), 1);
  expect(rangeOf(two, now).rangeText).toBe('2-3');
  expect(chosenOf(togglePage(two, 2), now)).toEqual([1]);
});

test('a wrong range says why and keeps the choice, and an empty field chooses nothing', () => {
  const now = items(0, 1, 2);
  const chosen = typePages(nonePages, now, '2');
  const wrong = typePages(chosen, now, '2, 9');
  expect(rangeOf(wrong, now).rangeError).toEqual({ error: 'out-of-range', part: '9' });
  expect(chosenOf(wrong, now)).toEqual([1]);
  expect(chosenOf(typePages(wrong, now, ''), now)).toEqual([]);
});

test('Shift chooses all pages between two, as they stand now, and can go back again', () => {
  const now = items(4, 0, 3, 1, 2);
  const two = onlyPage(0);
  const run = extendTo(two, now, 2);
  expect(chosenOf(run, now)).toEqual([0, 3, 1, 2]);
  expect(chosenOf(extendTo(run, now, 3), now)).toEqual([0, 3]);
  expect(chosenOf(extendTo(run, now, 4), now)).toEqual([4, 0]);
  // With Ctrl as well, the others stay.
  const more = extendTo(togglePage(two, 1), now, 2, true);
  expect(chosenOf(more, now)).toEqual([0, 1, 2]);
});

test('without a page to begin from, Shift begins with the first', () => {
  const now = items(4, 0, 3);
  expect(chosenOf(extendTo(nonePages, now, 0), now)).toEqual([4, 0]);
  // The one before was deleted.
  expect(chosenOf(extendTo(onlyPage(7), now, 0), now)).toEqual([4, 0]);
  expect(chosenOf(allPages(now), now)).toEqual([4, 0, 3]);
});
