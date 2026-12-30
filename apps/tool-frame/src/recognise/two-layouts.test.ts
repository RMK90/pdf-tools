import { expect, test } from 'vitest';
import type { RawLine } from './tesseract.ts';
import { cutOtherwise, doubted, leftOut, withSurer } from './two-layouts.ts';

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

test('a short line is left out where it begins under a line and nothing was read there', () => {
  const lines = [line(0, 0, 400, 40), line(0, 60, 400, 100)];
  const last = line(330, 122, 398, 155);
  const boxes = (...more: { box: [number, number, number, number]; kind: number }[]) =>
    leftOut([...lines, ...more], lines);
  // With paper above and below, and room for the full stop.
  expect(boxes(last)).toEqual([[322, 111, 398, 166]]);
  // From the left it begins as well.
  expect(boxes(line(2, 122, 60, 155))).toHaveLength(1);
  // Far from the text, in its middle, a speck, and what is there already.
  expect(boxes(line(330, 400, 398, 440))).toEqual([]);
  expect(boxes(line(150, 122, 220, 155))).toEqual([]);
  expect(boxes(line(380, 122, 398, 130))).toEqual([]);
  expect(boxes(line(300, 70, 398, 104))).toEqual([]);
});

test('the lines that the engine doubts most are looked at again, and eight at most', () => {
  const page = [read(0, ['كتاب', 90]), read(60, ['رظ', 6], ['اله', 40]), read(120, ['باب', 70])];
  const found = [0, 60, 120, 180].map((top) => line(0, top, 400, top + 40));
  expect(doubted(page, found).map((box) => box[1])).toEqual([60, 120]);
  const tops = Array.from({ length: 12 }, (_, at) => 60 * at);
  const poor = tops.map((top, at) => read(top, ['كتاب', 60 - at]));
  const boxes = doubted(
    poor,
    tops.map((top) => line(0, top, 400, top + 40)),
  );
  expect(boxes.map((box) => box[1])).toEqual(tops.toReversed().slice(0, 8));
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

test('a surer reading that loses digits does not come in', () => {
  const box = [0, 0, 400, 40] as const;
  const page = [read(0, ['كتاب', 38], ['6,150', 93])];
  expect(withSurer(page, box, [read(0, ['كتاب', 95], ['50', 93], ['1', 93])])).toBe(page);
  expect(withSurer(page, box, [read(0, ['كتاب', 95], ['6,150', 93])])).not.toBe(page);
  // Nor one with as many digits, and another number.
  expect(withSurer(page, box, [read(0, ['كتاب', 95], ['1,150', 93], ['5', 93])])).toBe(page);
});
