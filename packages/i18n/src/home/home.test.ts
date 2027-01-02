import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { checkCatalogues } from '../check.ts';
import type { Catalogue } from '../format.ts';
import { locales } from '../locales.ts';
import { homeWords } from './index.ts';

/** Every text with the path to it. A message with plural forms is one text. */
function flat(value: object, path = ''): [string, Catalogue[string]][] {
  return Object.entries(value).flatMap(([name, one]): [string, Catalogue[string]][] =>
    typeof one === 'string' || (typeof one === 'object' && one !== null && 'other' in one)
      ? [[`${path}${name}`, one as Catalogue[string]]]
      : flat(one as object, `${path}${name}.`),
  );
}

test('the home page with "Open a file" is written in every language', () => {
  expect(Object.keys(homeWords).toSorted()).toEqual(Object.keys(locales).toSorted());
  const catalogues = Object.fromEntries(
    Object.entries(homeWords).map(([locale, words]) => [locale, Object.fromEntries(flat(words))]),
  );
  expect(checkCatalogues(catalogues, 'en')).toEqual([]);
});

describe('every figure on the home page is one that we measured', () => {
  const doc = (name: string) =>
    readFileSync(new URL(`../../../../docs/${name}`, import.meta.url), 'utf8');
  const numbers = (text: string) => text.match(/\d+/g);

  test.each(Object.entries(homeWords))('%s', (_, { measured }) => {
    const mean = /^\| \*\*Mean\*\*.*$/m.exec(
      doc('studies/arabic-text.md').split('## The tool in three readers')[1] ?? '',
    )?.[0];
    expect(numbers(mean ?? '')?.slice(0, 2)).toEqual(['62', '91']);
    expect(numbers(measured.arabic.figure)).toEqual(['62', '91']);

    const hidden = /^\| Hidden text \| (\d+) \|$/m.exec(doc('tools/inspect.md'))?.[1];
    expect(numbers(measured.hidden.figure)).toEqual([hidden, '56']);
    expect(numbers(measured.ocr.figure)).toEqual([String(Object.keys(locales).length)]);
    expect(numbers(measured.word.figure)).toBeNull();
    const files = /None of (\d+) public files gets more pages/.exec(
      doc('tools/pdf-to-word.md'),
    )?.[1];
    expect(numbers(measured.word.on)).toEqual([files]);
  });
});
