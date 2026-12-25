import { expect, test } from 'vitest';
import type { Word } from '../text/words.ts';
import { markedRuns, rarestFirst, saysAny, searchFor } from './search.ts';

/** Words side by side on one line, each a tenth of the page wide. */
const line = (text: string): Word[] =>
  text.split(' ').map((word, at) => ({
    text: word,
    key: word,
    startsLine: at === 0,
    box: { x: at / 10, y: 0.1, width: 0.09, height: 0.02 },
  }));
/** The middles of the letters of these words. */
const over = (from: number, count: number) =>
  Array.from({ length: count }, (_, at) => ({ x: (from + at) / 10 + 0.045, y: 0.11 }));
const found = (marked: string, [from, count]: readonly [number, number], rest: string) =>
  searchFor(markedRuns(line(marked), [over(from, count)]))(4, line(rest)).map(({ text }) => text);

test('finds a name as a whole, and each part of it', () => {
  const name = ['Paid to Miriam Haddad today', [2, 2]] as const;
  expect(found(...name, 'From (Miriam Haddad), and Haddad alone')).toEqual([
    'Miriam Haddad',
    'Haddad',
  ]);
  expect(found(...name, 'MIRIAM said to Miriams friends')).toEqual(['MIRIAM', 'Miriams']);
});

test('short words count only as part of more, and numbers always', () => {
  expect(found('He is Li Bo now', [2, 2], 'Li went, Li Bo stayed')).toEqual(['Li Bo']);
  expect(found('Room 42 is free', [1, 1], 'In 42 and 420')).toEqual(['42']);
});

test('finds Arabic words with the article and with other endings', () => {
  expect(found('السيد محمود هنا', [1, 1], 'قال محمود ثم والمحمودي')).toEqual([
    'محمود',
    'والمحمودي',
  ]);
});

test('the rarest words come first, and all are counted', () => {
  const place = (text: string, page: number) => ({
    page,
    text,
    boxes: [{ x: 0, y: 0, width: 1, height: 1 }],
  });
  const places = [
    place('Page', 0),
    place('Haddad', 1),
    place('page', 1),
    place('Page', 2),
    place('haddad', 3),
  ];
  expect(rarestFirst(places).map(({ text, page }) => `${text} ${String(page)}`)).toEqual([
    'Haddad 1',
    'haddad 3',
    'Page 0',
    'page 1',
    'Page 2',
  ]);
});

test('the same word twice is two places, and a name over two lines has two boxes', () => {
  const search = searchFor([['miriam', 'haddad']]);
  expect(search(0, line('Haddad Haddad'))).toHaveLength(2);
  const [place] = search(0, [...line('By Miriam'), ...line('Haddad then')]);
  expect(place?.boxes).toHaveLength(2);
});

test('looks into notes and addresses', () => {
  const runs = [['miriam', 'haddad']];
  expect(saysAny('mail to miriam@example.com', runs)).toBe(true);
  expect(saysAny('Miriam', [])).toBe(false);
  expect(saysAny('nobody', runs)).toBe(false);
});
