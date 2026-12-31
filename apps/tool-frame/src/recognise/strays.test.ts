import { expect, test } from 'vitest';
import { withoutStrays } from './strays.ts';
import type { RawLine } from './tesseract.ts';

/** A line from its foot and its words, each as "word:confidence", 90 where there is none. */
const line = (foot: number, text: string, { from = 1000, wide = 50, tall = 40 } = {}): RawLine => ({
  isLtr: false,
  baseline: { x0: 0, y0: foot, x1: 1000, y1: foot },
  words: text.split(' ').map((word, at) => {
    const [own = '', confidence = '90'] = word.split(/:(?=\d+$)/);
    const x1 = from - at * (wide + 10);
    const bbox = { x0: x1 - wide, y0: foot - tall, x1, y1: foot };
    return { text: own, confidence: Number(confidence), bbox };
  }),
});
const textOf = (lines: readonly RawLine[]) =>
  lines.map(({ words }) => words.map(({ text }) => text).join(' '));

const VERSE = 'ابنِ صُبَيرَةَ ووُلِدَت له بها عبدُ اللهِ وعبدُ اللهِ بنُ مسعودٍ وأخوهُ عُتبَةُ';
const [first, second, third, fourth] = [100, 180, 260, 340].map((foot) =>
  line(foot, VERSE, { tall: 60 }),
) as [RawLine, RawLine, RawLine, RawLine];
const marks = { tall: 12, wide: 20 };

test('a line of stray marks between two lines is left out', () => {
  const stray = line(150, 'و:55 ع:40 ع:15 و:32 ءِ:30', marks);
  expect(withoutStrays([first, stray, second, third])).toEqual([first, second, third]);
  expect(withoutStrays([stray, second, third, fourth])).toEqual([second, third, fourth]);
});

test('the number of a note among them goes to its line', () => {
  const stray = line(150, 'رم:49 كر:41 (٦):87 ار:33', { ...marks, from: 700 });
  const lines = withoutStrays([first, stray, second, third]);
  expect(lines).toHaveLength(3);
  expect(textOf(lines)[0]).toBe(VERSE);
  expect(textOf(lines)[1]).toBe(VERSE.replace('عبدُ اللهِ وعبدُ', 'عبدُ (٦) اللهِ وعبدُ'));
});

test('the sure number of a note does not vouch for the marks beside it', () => {
  const stray = line(150, '(١):99 ::6 ١:93 ل:26', { ...marks, from: 700 });
  const lines = withoutStrays([first, stray, second, third]);
  expect(lines).toHaveLength(3);
  expect(textOf(lines)[1]).toBe(VERSE.replace('بها عبدُ', 'بها (١) عبدُ'));
});

test('the number of a note by itself stays a line', () => {
  const lines = [first, line(150, '(١):99', { ...marks, from: 700 }), second, third];
  expect(withoutStrays(lines)).toEqual(lines);
});

test.each([
  ['a page number', line(340, '١٧:40', { from: 550 })],
  ['one word at the end of a paragraph', line(340, 'نقص:35')],
  ['one letter', line(340, 'و:20', { from: 520 })],
  ['a heading of one word', line(20, 'باب:30', { from: 550 })],
])('%s with a place of its own stays, however unsure', (_, own) => {
  const lines = [first, second, third, own].toSorted((a, b) => a.baseline.y0 - b.baseline.y0);
  expect(withoutStrays(lines)).toEqual(lines);
});

test('a short line that is only closer than the others stays', () => {
  const close = line(306, 'الحكومة:21', { tall: 40 });
  expect(withoutStrays([first, second, third, close])).toEqual([first, second, third, close]);
});

test('what stands between two lines stays if it was read surely, or is as long as they are', () => {
  const sure = [first, line(150, 'صح:85', marks), second, third];
  expect(withoutStrays(sure)).toEqual(sure);
  const long = [first, line(150, VERSE.replaceAll(/(?= |$)/g, ':40'), marks), second, third];
  expect(withoutStrays(long)).toEqual(long);
});

test('what stands beside a line stays', () => {
  const beside = line(170, 'م:30', { from: 200 });
  const short = line(180, 'ابنِ صُبَيرَةَ ووُلِدَت له بها', { from: 1000 });
  const lines = [first, beside, short, third];
  expect(withoutStrays(lines)).toEqual(lines);
});

test('a page of few lines says nothing of how far they are apart', () => {
  const lines = [line(150, 'و:20', marks), second];
  expect(withoutStrays(lines)).toEqual(lines);
});
