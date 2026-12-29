import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import {
  recognisedProblems,
  UNREAD_LIMIT,
  type RecognisedText,
} from '../../packages/reading/src/index.ts';
import { scans } from '../scans.ts';

const wordsOf = (lines: readonly string[]) => new Set(lines.flatMap((line) => line.split(' ')));

test.each(scans)(
  '$name: what was recorded keeps the contract',
  ({ name, text, languages, slant = 0 }) => {
    const file = new URL(`${name}.json`, import.meta.url);
    const read = JSON.parse(readFileSync(file, 'utf8')) as RecognisedText;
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
    expect(share).toBeGreaterThan(0.7);
  },
);
