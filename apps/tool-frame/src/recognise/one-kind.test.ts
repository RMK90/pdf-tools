import { expect, test } from 'vitest';
import { withOneKind } from './one-kind.ts';
import type { RawLine } from './tesseract.ts';

const read = (text: string, confidence = 70, isLtr = false) =>
  withOneKind([
    {
      isLtr,
      baseline: { x0: 0, y0: 40, x1: 400, y1: 40 },
      words: text
        .split(' ')
        .map((word) => ({ text: word, confidence, bbox: { x0: 0, y0: 0, x1: 40, y1: 40 } })),
    } satisfies RawLine,
  ])
    .flatMap(({ words }) => words.map((word) => word.text))
    .join(' ');

test('a number that was read in the other digits gets those of the page', () => {
  expect(read('رقم 65 و ١٩٦٧ و ٢٣ و ٦٨ و ٤٥ في ٠8')).toBe('رقم ٦٥ و ١٩٦٧ و ٢٣ و ٦٨ و ٤٥ في ٠٨');
});

test('a dot or a stroke is no number where the page writes 0 to 9', () => {
  expect(read('عام 1967 و 23 و 68 و 45 ٠ كتاب، ١')).toBe('عام 1967 و 23 و 68 و 45 كتاب،');
  expect(read('عام 1967 و 23 و 68 و 45 و ٢٧')).toBe('عام 1967 و 23 و 68 و 45 و ٢٧');
});

test('a page with both kinds keeps both, and Latin words keep theirs', () => {
  const both = 'عام 2024 و 25 و ٢٠٢٥ و ٣٢ و ٤٥';
  expect(read(both)).toBe(both);
  const latin = 'COVID-19 و ١٩٦٧ و ٢٣ و ٦٨ و ٤٥';
  expect(read(latin)).toBe(latin);
});

test('a number beside a Latin word, or one of several digits that is sure, was read right', () => {
  const page = '١٩٦٧ و ٢٣ و ٦٨ و ٤٥ و ٣٢';
  for (const words of ['ISO 9001', 'Windows 11', '1 Finance'])
    expect(read(`${words} و ${page}`)).toBe(`${words} و ${page}`);
  expect(read(`رقم 65 و ${page}`, 96)).toBe(`رقم 65 و ${page}`);
  // One digit alone says little, however sure it is.
  expect(read(`المادة 7 و ${page}`, 96)).toBe(`المادة ٧ و ${page}`);
});
