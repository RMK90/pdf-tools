import type { Letter } from '../../../packages/reading/src/index.ts';
import { expect, test } from 'vitest';
import { textOfBlock } from './blocks.ts';
import { tidy, type PageParts, type StyledLetter } from './page.ts';
import { planPages } from './plan.ts';

/** Letters ten points wide and high, from the left or, for Arabic, from the right edge at 500. */
function line(text: string, top: number, from = 0, isRtl = false): StyledLetter[] {
  return Array.from(text).map((letter, at): StyledLetter => {
    const left = isRtl ? 500 - from - (at + 1) * 10 : from + at * 10;
    const place: Letter = {
      text: letter,
      left,
      right: left + 10,
      top,
      bottom: top + 10,
      baseline: top + 8,
      size: 10,
      turn: 0,
      isFirst: at === 0,
    };
    return { ...place, isBold: false, isItalic: false, colour: undefined };
  });
}
const page = (letters: StyledLetter[], more: Partial<PageParts> = {}): PageParts => ({
  width: 500,
  height: 800,
  letters,
  rules: [],
  dots: [],
  tags: undefined,
  furniture: new Set(),
  ...more,
});
const texts = (parts: PageParts) =>
  planPages([parts], 'places')[0]?.blocks.map(
    (block) => `${block.kind}: ${tidy(textOfBlock(block))}`,
  );

test('joins the lines of a paragraph, and ends it where the next word had room', () => {
  const letters = [
    ...line('aaaa bbbb cccc dddd eeee ffff gggg hhhh', 0),
    ...line('iiii jjjj.', 14),
    ...line('kkkk llll mmmm nnnn oooo pppp qqqq rrrr', 28),
    ...line('ssss.', 42),
  ];
  expect(texts(page(letters))).toEqual([
    'paragraph: aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj.',
    'paragraph: kkkk llll mmmm nnnn oooo pppp qqqq rrrr ssss.',
  ]);
});

test('does the same from the right: a short last line ends at the left', () => {
  const full = 'اااا بببب جججج دددد هههه وووو زززز حححح';
  const letters = [
    ...line(full, 0, 0, true),
    ...line('طططط يييي.', 14, 0, true),
    ...line(full, 28, 0, true),
    ...line('كككك.', 42, 0, true),
  ];
  const [{ blocks } = { blocks: [] }] = planPages([page(letters)], 'places');
  expect(blocks.map((block) => tidy(textOfBlock(block)))).toEqual([
    `${full} طططط يييي.`,
    `${full} كككك.`,
  ]);
  expect(blocks.every(({ isRtl }) => isRtl)).toBe(true);
});

test('an item begins with its label, and its second line belongs to it', () => {
  const letters = [
    ...line('• aaaa bbbb cccc dddd eeee ffff gggg hhhh', 0),
    ...line('iiii jjjj', 14, 20),
    ...line('• kkkk', 28),
  ];
  expect(texts(page(letters))).toEqual([
    'item: aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj',
    'item: kkkk',
  ]);
});

test('reads a ruled Arabic table from the right', () => {
  const across = (y: number) => [100, y, 500, y + 1] as const;
  const down = (x: number) => [x, 0, x + 1, 60] as const;
  const letters = [
    ...line('اب', 10, 10, true),
    ...line('جد', 10, 210, true),
    ...line('هو', 40, 10, true),
    ...line('12', 40, 120),
  ];
  const rules = [across(0), across(30), across(59), down(100), down(300), down(499)];
  const [{ blocks } = { blocks: [] }] = planPages([page(letters, { rules })], 'places');
  expect(blocks).toEqual([
    {
      kind: 'table',
      isRtl: true,
      rows: [
        ['اب', 'جد'],
        ['هو', '12'],
      ],
    },
  ]);
});

test('keeps a paragraph whole that runs around a picture', () => {
  const wide = 'aaaa bbbb cccc dddd eeee ffff gggg hhhh';
  const letters = [
    ...line(wide, 0),
    ...line('iiii jjjj kkkk', 14),
    ...line('llll mmmm nnnn', 28),
    ...line('oooo pppp qqqq', 42),
    ...line(wide, 56),
  ];
  expect(texts(page(letters))).toHaveLength(1);
});

test('a small number above the line stays in its word', () => {
  const [small] = line('2', 0, 40);
  const raised = { ...(small as StyledLetter), size: 6, baseline: 4, right: 45, bottom: 6 };
  const letters = [...line('aaaa', 0), raised, ...line('bbbb cccc', 0, 60)];
  expect(texts(page(letters))).toEqual(['paragraph: aaaa2 bbbb cccc']);
});

test('reads a table that has lines between its rows only', () => {
  const rules = [0, 40, 80, 120].map((y) => [0, y, 400, y + 1] as const);
  const letters = [0, 40, 80].flatMap((y) => [
    ...line('name', y + 5),
    ...line('aaaa bbbb cccc dddd', y + 5, 150),
    ...line('eeee ffff', y + 20, 150),
  ]);
  const [plan] = planPages([page(letters, { rules })], 'places');
  const row = ['name', 'aaaa bbbb cccc dddd eeee ffff'];
  expect(plan?.blocks).toEqual([{ kind: 'table', isRtl: false, rows: [row, row, row] }]);
});

test('lines across a page of text do not make it a table', () => {
  const rules = [0, 100, 200, 300].map((y) => [0, y, 500, y + 1] as const);
  const long = 'aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj';
  const letters = [0, 100, 200].flatMap((y) => [
    ...line('head', y + 10),
    ...line('date', y + 10, 300),
    ...[24, 38, 52, 66].flatMap((more) => line(long, y + more)),
  ]);
  const [plan] = planPages([page(letters, { rules })], 'places');
  expect(plan?.blocks.filter(({ kind }) => kind === 'table')).toEqual([]);
});
