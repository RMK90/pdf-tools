import { describe, expect, test } from 'vitest';
import { withArabicCommas } from './commas.ts';
import type { SeeDigits } from './digits.ts';
import type { Grey } from './picture.ts';
import type { RawLine } from './tesseract.ts';

/** A word from 100 to 160, with a sign at its left that is made of these boxes. */
const paper = (boxes: readonly (readonly [top: number, bottom: number])[]): Grey => {
  const dots = new Uint8Array(400 * 100).fill(255);
  const fill = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y < y1; y++) dots.fill(0, y * 400 + x0, y * 400 + x1);
  };
  fill(110, 42, 160, 58);
  for (const [top, bottom] of boxes) fill(100, top, 104, bottom);
  return { width: 400, height: 100, dots };
};
const lineOf = (text: string, isLtr = false): RawLine => ({
  isLtr,
  baseline: { x0: 0, y0: 58, x1: 400, y1: 58 },
  words: [{ text, confidence: 90, bbox: { x0: 100, y0: 38, x1: 160, y1: 62 } }],
});
const sees =
  (sign: string, sure = 1): SeeDigits =>
  () => [
    { sign, sure, at: 0 },
    { sign: 'x', sure: 1, at: 0.5 },
  ];
const read = (text: string, picture: Grey, see: SeeDigits, isLtr = false) =>
  withArabicCommas([lineOf(text, isLtr)], { picture, slant: 0 }, see)[0]?.words[0]?.text;

describe('withArabicCommas', () => {
  test('«؛» is of two parts, and a comma of one', () => {
    expect(read('كتاب؛', paper([[50, 58]]), sees(','))).toBe('كتاب،');
    const both = paper([
      [44, 50],
      [54, 58],
    ]);
    expect(read('كتاب؛', both, sees(','))).toBe('كتاب؛');
  });
  test('a full stop that looks like a comma is one', () => {
    const picture = paper([[52, 58]]);
    expect(read('كتاب.', picture, sees(','))).toBe('كتاب،');
    expect(read('كتاب.', picture, sees('.'))).toBe('كتاب.');
    expect(read('كتاب.', picture, sees(',', 0.4))).toBe('كتاب.');
  });
  test('«ء» is one only for a sure look', () => {
    const picture = paper([[52, 58]]);
    expect(read('كتابء', picture, sees(','))).toBe('كتاب،');
    expect(read('كتابء', picture, sees(',', 0.8))).toBe('كتابء');
  });
  test.each(['الشتاء', 'ضوء', 'شيء'])('«%s» ends in ء unless a comma is beyond doubt', (text) => {
    expect(read(text, paper([[52, 58]]), sees(',', 0.89))).toBe(text);
    expect(read(text, paper([[52, 58]]), sees(','))).toBe(text.replace('ء', '،'));
  });
  test.each(['»', '»؛', '؛,', 'ء', '*'])(
    '«%s» at the end of a word is one comma where one is seen',
    (end) => {
      const picture = paper([[52, 58]]);
      expect(read(`كتاب${end}`, picture, sees(','))).toBe('كتاب،');
      expect(read(`كتاب${end}`, picture, sees('»'))).toBe(`كتاب${end}`);
    },
  );
  test.each(['»', '6', '+', 'م', ')', '»)'])(
    '«%s» by itself is a comma where nothing else is seen',
    (text) => {
      const alone = (width: number, signs = ',') => {
        const dots = new Uint8Array(400 * 100).fill(255);
        for (let y = 52; y < 60; y++) dots.fill(0, y * 400 + 100, y * 400 + 100 + width);
        const bbox = { x0: 100, y0: 50, x1: 100 + width, y1: 62 };
        const others = [200, 260].map((x0) => ({
          text: 'كتاب',
          confidence: 90,
          bbox: { x0, y0: 38, x1: x0 + 50, y1: 62 },
        }));
        const line = { ...lineOf(''), words: [...others, { text, confidence: 40, bbox }] };
        const see: SeeDigits = () => Array.from(signs, (sign) => ({ sign, sure: 0.95, at: 0 }));
        const page = { picture: { width: 400, height: 100, dots }, slant: 0 };
        return withArabicCommas([line], page, see)[0]?.words.at(-1)?.text;
      };
      expect(alone(6)).toBe('،');
      expect(alone(6, ',x')).toBe(text);
      expect(alone(20)).toBe(text);
    },
  );
  test('a line that runs from the left is left alone', () => {
    expect(read('library.', paper([[52, 58]]), sees(','), true)).toBe('library.');
  });
});
