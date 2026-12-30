import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import {
  recognisedProblems,
  UNREAD_LIMIT,
  type RecognisedText,
} from '../../packages/reading/src/index.ts';
import { reports, scans } from '../scans.ts';

const recorded = (name: string) =>
  JSON.parse(readFileSync(new URL(`${name}.json`, import.meta.url), 'utf8')) as RecognisedText;
/** Without vowel marks, of which the engine gets many wrong. */
const wordsOf = (lines: readonly string[]) =>
  new Set(lines.flatMap((line) => line.replaceAll(/[\u064B-\u0652]/gu, '').split(' ')));

test.each(scans)(
  '$name: what was recorded keeps the contract',
  ({ name, text, languages, slant = 0 }) => {
    const read = recorded(name);
    expect(recognisedProblems(read)).toEqual([]);
    expect(read.languages).toEqual(languages);

    const [page] = read.pages;
    expect([page?.width, page?.height]).toEqual([595, 842]);
    expect(Math.abs((page?.slant ?? 90) - slant)).toBeLessThan(0.2);
    expect(page?.unread).toBeLessThan(UNREAD_LIMIT);
    // The lines come in the order of the page: the first word is that of the title.
    const found = wordsOf(
      page?.lines.map(({ words }) => words.map((one) => one.text).join(' ')) ?? [],
    );
    const wanted = [...wordsOf(text)];
    const share = wanted.filter((word) => found.has(word)).length / wanted.length;
    // Among all those marks it reads the letters less well too.
    expect(share).toBeGreaterThan(name === 'arabic-vowelled' ? 0.55 : 0.7);
  },
);

test.each(reports)('$name: both pages were recorded', ({ name, languages, pages }) => {
  const read = recorded(name);
  expect(recognisedProblems(read)).toEqual([]);
  expect(read.languages).toEqual(languages);
  expect(read.pages).toHaveLength(pages.length);
  for (const [at, { lines, unread }] of read.pages.entries()) {
    expect(unread).toBeLessThan(UNREAD_LIMIT);
    const found = wordsOf(lines.map(({ words }) => words.map((one) => one.text).join(' ')));
    const wanted = [...wordsOf(pages[at]?.map(({ text }) => text) ?? [])];
    expect(wanted.filter((word) => found.has(word)).length / wanted.length).toBeGreaterThan(0.7);
  }
});

test('a short word alone on the last line of a paragraph is there', () => {
  const lines = recorded('arabic-latin').pages[0]?.lines ?? [];
  expect(lines.map(({ words }) => words.map((one) => one.text).join(' '))).toContain('نقص.');
});
