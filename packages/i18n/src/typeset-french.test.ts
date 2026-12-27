import { expect, test } from 'vitest';
import { about, aboutWithAds } from './legal/about/index.ts';
import { catalogues, toolContent } from './index.ts';
import { typeset } from './typeset-french.ts';

/** Every text of a language, however deep it lies. */
const textsIn = (value: unknown): string[] =>
  typeof value === 'string'
    ? [value]
    : typeof value === 'object' && value !== null
      ? Object.values(value).flatMap(textsIn)
      : [];

test('French has a narrow no-break space before high marks and inside quotation marks', () => {
  const texts = [
    ...textsIn(catalogues.fr),
    ...Object.values(toolContent).flatMap((tool) => [
      ...textsIn([tool.page.fr, tool.labels.fr, tool.name.fr, tool.summary.fr, tool.keywords.fr]),
      ...Object.values(tool.variants).flatMap((page) => textsIn(page.fr)),
    ]),
    ...textsIn([about.fr, aboutWithAds.fr]),
  ];
  expect(texts.length).toBeGreaterThan(1500);
  // A ratio such as 16:9 has none, nor does a mark that opens a text.
  const wrong = /(?<!^)(?<!\u202F)[?!;»]|(?<!\u202F)(?<!\d(?=:\d)):|«(?!\u202F)|\d \d{3}(?!\d)/;
  expect(texts.filter((text) => wrong.test(text))).toEqual([]);
  // English quotation marks belong to other languages.
  expect(texts.filter((text) => /[“”"’]/.test(text))).toEqual([]);
});

test('the spaces are set in lists and objects alike, and nothing else changes', () => {
  expect(typeset({ a: ['Oui ? « Non »', '16:9, 1 000 et 50 %'], b: 3 })).toEqual({
    a: ['Oui\u202F? «\u202FNon\u202F»', '16:9, 1\u202F000 et 50\u202F%'],
    b: 3,
  });
});
