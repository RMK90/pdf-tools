import { expect, test } from 'vitest';
import { arabicLines, generateArabicPdf } from '../../../../fixtures/arabic.ts';
import { comparedPdf, type ComparedPage } from '../../../../fixtures/compare.ts';
import { collect } from '../../../../fixtures/pdf.ts';
import { bytesSource, type Comparison } from '../engine.ts';
import { createMupdfEngine } from '../mupdf-engine.ts';

function compare(before: Uint8Array, after: Uint8Array): Comparison {
  const engine = createMupdfEngine();
  return engine.compare(engine.open(bytesSource(before)), engine.open(bytesSource(after)));
}
const pages = (before: readonly ComparedPage[], after: readonly ComparedPage[]) =>
  compare(comparedPdf(before), comparedPdf(after));
/** What was found, without its places. */
const said = ({ pairs }: Comparison) =>
  pairs.flatMap(({ differences }) =>
    differences.map(({ kind, before, after }) => [kind, before, after]),
  );

const contract = [
  'The tenant pays a rent of 350 each month.',
  'The rent is due on the first day.',
  'Either side may end this contract.',
];

test('nothing is found in the same file, saved by itself or by another program', () => {
  const { total, pairs, textless } = pages([{ lines: contract }], [{ lines: contract }]);
  expect({ total, pairs, textless }).toEqual({
    total: 0,
    pairs: [{ pages: [0, 0], differences: [] }],
    textless: [[], []],
  });
});

test('a changed word is found alone, with its place on both pages', () => {
  const changed = contract.map((line) => line.replace('350', '390'));
  const found = pages([{ lines: contract }], [{ lines: changed }]);
  expect(said(found)).toEqual([['text', '350', '390']]);
  const [[before], [after]] = found.pairs[0]?.differences[0]?.boxes ?? [[], []];
  for (const box of [before, after]) {
    // On the first line, which stands 60 points from the top and the left.
    expect(box?.y).toBeGreaterThan(0.05);
    expect(box?.y).toBeLessThan(0.08);
    expect(box?.x).toBeGreaterThan(0.2);
    expect((box?.x ?? 1) + (box?.width ?? 1)).toBeLessThan(0.5);
  }
});

test('words that go to the next line, or a new space between lines, are no difference in text', () => {
  const wrapped = contract.join(' ').match(/.{1,30}(?: |$)/g) ?? [];
  expect(
    said(pages([{ lines: contract }], [{ lines: wrapped.map((line) => line.trim()) }])),
  ).toEqual([]);
  expect(said(pages([{ lines: contract }], [{ lines: contract, leading: 26 }]))).toEqual([]);
});

test('words put in and taken out are told apart, and the rest moves without a word', () => {
  const [first = '', ...rest] = contract;
  const longer = [first, 'Pets are not allowed.', ...rest];
  expect(said(pages([{ lines: contract }], [{ lines: longer }]))).toEqual([
    ['text', '', 'Pets are not allowed.'],
  ]);
  expect(said(pages([{ lines: longer }], [{ lines: contract }]))).toEqual([
    ['text', 'Pets are not allowed.', ''],
  ]);
});

test('a new line is shown as that line, although its neighbours begin and end alike', () => {
  const line = (sum: number) => `The rent is ${String(sum)} each month`;
  const [three, two] = [[1, 2, 3].map(line), [1, 3].map(line)];
  expect(said(pages([{ lines: two }], [{ lines: three }]))).toEqual([['text', '', line(2)]]);
  expect(said(pages([{ lines: three }], [{ lines: two }]))).toEqual([['text', line(2), '']]);
});

test('a sentence that moved to the middle of the next page is a difference', () => {
  const [first, second] = [contract, contract.map((text) => `${text} Really.`)];
  const moved = 'This sentence goes elsewhere.';
  const put = (lines: readonly string[]) => [...lines.slice(0, 2), moved, ...lines.slice(2)];
  const found = pages(
    [{ lines: put(first) }, { lines: second }],
    [{ lines: first }, { lines: put(second) }],
  );
  expect(said(found)).toEqual([
    ['text', moved, ''],
    ['text', '', moved],
  ]);
});

test('lines pushed to the next page are no difference', () => {
  const lines = Array.from({ length: 30 }, (_, at) => `Line ${String(at)} has word${String(at)}`);
  const longer = ['A new line', ...lines];
  const split = (all: readonly string[]) => [{ lines: all.slice(0, 15) }, { lines: all.slice(15) }];
  expect(said(pages(split(lines), split(longer)))).toEqual([['text', '', 'A new line']]);
});

test('a drawing without text is found by looking', () => {
  const area = [300, 400, 80, 40] as const;
  const found = pages([{ lines: contract }], [{ lines: contract, area }]);
  expect(said(found)).toEqual([['picture', '', '']]);
  const [box] = found.pairs[0]?.differences[0]?.boxes[1] ?? [];
  expect((box?.x ?? 0) * 595).toBeCloseTo(300, -1.2);
  expect((box?.width ?? 0) * 595).toBeCloseTo(80, -1.4);
});

test('pages put in, taken out and of another size are named', () => {
  const more = { lines: ['Something else entirely stands here now'] };
  expect(said(pages([{ lines: contract }], [{ lines: contract }, more]))).toEqual([
    ['page-added', '', ''],
  ]);
  expect(said(pages([more, { lines: contract }], [{ lines: contract }]))).toEqual([
    ['page-removed', '', ''],
  ]);
  expect(said(pages([{ lines: contract }], [{ lines: contract, size: [612, 842] }]))).toEqual([
    ['size', '', ''],
  ]);
});

test('a page with nothing in common is one difference, not hundreds', () => {
  const words = (seed: string) =>
    Array.from({ length: 20 }, (_, at) => `${seed}${String(at)} ${seed}x${String(at)}`);
  expect(said(pages([{ lines: words('a') }], [{ lines: words('b') }]))).toEqual([['page', '', '']]);
});

test('pages without text are named, since only their pictures are compared', () => {
  const area = [100, 100, 200, 200] as const;
  const { textless, total } = pages([{ lines: [], area }], [{ lines: [], area }]);
  expect(textless).toEqual([[0], [0]]);
  expect(total).toBe(0);
});

test('Arabic is compared by words, in whatever way a file stores it', () => {
  const file = (way: 'letters' | 'presentation', lines = arabicLines) =>
    collect(generateArabicPdf(lines, way));
  const texts = said(compare(file('letters'), file('presentation'))).filter(
    ([kind]) => kind === 'text',
  );
  expect(texts).toEqual([]);
  const fewer = arabicLines.filter((_, at) => at !== 4);
  expect(said(compare(file('letters'), file('letters', fewer)))).toEqual([
    ['text', 'الصفحة ١٢٣ من ٤٥٦', ''],
  ]);
});

test('says how many there are when it lists only the first ones', () => {
  const lines = (word: string) =>
    Array.from({ length: 40 }, (_, at) => `same${String(at)} here ${word}${String(at)} and`);
  const many = (word: string) =>
    Array.from({ length: 30 }, () => ({ lines: lines(word), leading: 18 }));
  const { total, pairs } = pages(many('a'), many('b'));
  expect(total).toBe(1200);
  expect(pairs.flatMap(({ differences }) => differences)).toHaveLength(1000);
});
