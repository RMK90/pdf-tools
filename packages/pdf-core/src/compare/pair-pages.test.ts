import { expect, test } from 'vitest';
import { pairPages } from './pair-pages.ts';

const page = (text: string) => text.split(' ').filter(Boolean);
const [one, two, three] = [
  page('the first page speaks of apples and of pears'),
  page('on the second one we read about distant rivers'),
  page('mountains rise at last where this story ends'),
];

test('a page put in or taken out moves no other', () => {
  const added = page('a wholly new page');
  expect(pairPages([one, two, three], [one, added, two, three])).toEqual([
    [0, 0],
    [undefined, 1],
    [1, 2],
    [2, 3],
  ]);
  expect(pairPages([one, two, three], [one, three])).toEqual([
    [0, 0],
    [1, undefined],
    [2, 1],
  ]);
});

test('a changed page is paired with what it was, beside new ones', () => {
  const changed = page('on the second one we read about distant oceans');
  const added = page('nothing like anything before it');
  expect(pairPages([one, two, three], [one, added, changed, three])).toEqual([
    [0, 0],
    [undefined, 1],
    [1, 2],
    [2, 3],
  ]);
});

test('a page written anew stays a pair, and a moved one is taken out here and put in there', () => {
  expect(pairPages([one, two, three], [one, page('all of it is different'), three])).toEqual([
    [0, 0],
    [1, 1],
    [2, 2],
  ]);
  expect(pairPages([one, two], [two, one])).toEqual([
    [0, undefined],
    [1, 0],
    [undefined, 1],
  ]);
});

test('scans have no words and are paired in order', () => {
  expect(pairPages([[], [], []], [[], []])).toEqual([
    [0, 0],
    [1, 1],
    [2, undefined],
  ]);
});
