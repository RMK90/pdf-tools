import { expect, test } from 'vitest';
import { withListLetters } from './list-letters.ts';
import type { RawLine } from './tesseract.ts';

const page = (...lines: string[]): RawLine[] =>
  lines.map((line, at) => ({
    isLtr: false,
    baseline: { x0: 0, y0: 60 * at + 40, x1: 400, y1: 60 * at + 40 },
    words: line.split(' ').map((text, place) => ({
      text,
      confidence: 90,
      bbox: { x0: 360 - 40 * place, y0: 60 * at, x1: 390 - 40 * place, y1: 60 * at + 40 },
    })),
  }));
const texts = (lines: readonly RawLine[]) =>
  lines.map(({ words }) => words.map(({ text }) => text).join(' '));

test('before «ب» the first item of a list is «ا», which looks like ١', () => {
  const read = page('١ الحبوب الخضراء', 'من سعر ١', 'ب الحبوب الحمراء', '١ من هذا');
  expect(texts(withListLetters(read))).toEqual([
    'ا الحبوب الخضراء',
    'من سعر ١',
    'ب الحبوب الحمراء',
    '١ من هذا',
  ]);
  expect(texts(withListLetters(page('١- الحبوب', 'ب- الارز')))[0]).toBe('ا- الحبوب');
});

test('numbers stay numbers', () => {
  const numbers = page('١ الحبوب', '٢ الارز', 'ب القمح');
  expect(withListLetters(numbers)).toBe(numbers);
  const alone = page('١ الحبوب', 'الارز');
  expect(withListLetters(alone)).toBe(alone);
});
