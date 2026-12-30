import { expect, test } from 'vitest';
import type { RawLine } from './tesseract.ts';
import { cutOtherwise, withSurer } from './two-layouts.ts';

const line = (...box: [number, number, number, number]) => ({ box, kind: 1 });
/** One word after another, of a line of Arabic. */
const read = (top: number, ...words: [string, number][]): RawLine => ({
  isLtr: false,
  baseline: { x0: 0, y0: top + 30, x1: 400, y1: top + 30 },
  words: words.map(([text, confidence], at) => ({
    text,
    confidence,
    bbox: { x0: 300 - 100 * at, y0: top, x1: 390 - 100 * at, y1: top + 40 },
  })),
});

test('only lines that are cut in another way are looked at again, and no half of a verse', () => {
  const lines = [line(0, 0, 400, 40), line(0, 60, 400, 100), line(0, 120, 180, 160)];
  const verse = line(220, 120, 400, 160);
  const others = [line(4, 1, 400, 40), line(0, 45, 400, 100), line(0, 120, 400, 160)];
  expect(cutOtherwise([...lines, verse], others)).toEqual([[0, 60, 400, 100]]);
});

test('the surer reading of a line stays, in its place', () => {
  const page = [read(0, ['كتاب', 90]), read(60, ['رظ', 6], ['اله', 40]), read(120, ['باب', 90])];
  const texts = (lines: readonly RawLine[]) =>
    lines.map(({ words }) => words.map(({ text }) => text).join(' '));
  const box = [0, 60, 400, 100] as const;
  const surer = read(60, ['الفصل', 91], ['الرابع', 90]);
  expect(texts(withSurer(page, box, [surer]))).toEqual(['كتاب', 'الفصل الرابع', 'باب']);
  expect(withSurer(page, box, [read(60, ['من', 95])])).toBe(page);
  expect(withSurer(page, box, [read(60, ['الفصل', 30], ['الرابع', 25])])).toBe(page);
});

test('a line that was left out comes in, and noise does not', () => {
  const page = [read(0, ['كتاب', 90]), read(120, ['باب', 90])];
  const box = [0, 60, 400, 100] as const;
  expect(withSurer(page, box, [read(60, ['نقص.', 85])]).at(1)?.words[0]?.text).toBe('نقص.');
  expect(withSurer(page, box, [read(60, ['نقص.', 35])])).toBe(page);
});
