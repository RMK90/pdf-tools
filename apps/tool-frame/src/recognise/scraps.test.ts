import { expect, test } from 'vitest';
import type { SeeDigits } from './digits.ts';
import type { Grey } from './picture.ts';
import { withoutScraps } from './scraps.ts';
import type { RawLine } from './tesseract.ts';

const page = {
  picture: { width: 400, height: 400, dots: new Uint8Array(400 * 400).fill(255) } satisfies Grey,
  slant: 0,
};
const nothing: SeeDigits = () => [{ sign: 'x', sure: 1, at: 0.5 }];
/** Each line as "word:confidence", 90 where there is none. */
const read = (lines: readonly string[], see: SeeDigits = nothing) =>
  withoutScraps(
    lines.map((line, at): RawLine => ({
      isLtr: false,
      baseline: { x0: 0, y0: 60 * at + 40, x1: 400, y1: 60 * at + 40 },
      words: line.split(' ').map((word, place) => {
        const [text = '', confidence = '90'] = word.split(/:(?=\d+$)/);
        const bbox = { x0: 360 - 50 * place, y0: 60 * at, x1: 390 - 50 * place, y1: 60 * at + 40 };
        return { text, confidence: Number(confidence), bbox };
      }),
    })),
    page,
    see,
  ).map(({ words }) => words.map(({ text }) => text).join(' '));

test.each([
  'La:0',
  'mm:29',
  'des:91',
  're:80',
  'Co.:0',
  'D:90',
  'ocË:23',
  '(he:21',
  'Lq:16',
  'ë:84',
])('%s in a page of Arabic letters is a gap', (scrap) => {
  expect(read([`كتاب ${scrap} باب`])).toEqual(['كتاب باب']);
  expect(read([scrap, 'باب'])).toEqual(['باب']);
});

test.each(['Finance:85', 'COVID-19:80', 'A76/4:85', 'WHO:92', 'kg:93', 'cm:90', 'Taxpayer:84'])(
  '%s stays',
  (word) => {
    expect(read([`كتاب ${word} باب`])).toEqual([`كتاب ${word.replace(/:.*/, '')} باب`]);
  },
);

test('a page with Latin words may have short and unsure ones too', () => {
  const [line] = read(['the:96 Internal:93 Revenue:91 Service:96 of:60 IRS:35 La:5', 'كتاب']);
  expect(line).toBe('the Internal Revenue Service of IRS');
});

test('where a number stands it is one', () => {
  const sees: SeeDigits = () => [
    { sign: '٢', sure: 0.99, at: 0.3 },
    { sign: '٩', sure: 0.99, at: 0.6 },
  ];
  expect(read(['المؤرخ ad:28 شوال'], sees)).toEqual(['المؤرخ ٢٩ شوال']);
  // Old print draws 1 like I.
  expect(read(['في II:88 الأول 1385'])).toEqual(['في 11 الأول 1385']);
  expect(read(['في II:88 الأول'])).toEqual(['في الأول']);
});
