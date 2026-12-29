import { expect, test } from 'vitest';
import {
  blocksProblems,
  onPage,
  recognisedProblems,
  textOfBlock,
  type DocumentBlocks,
  type RecognisedText,
  type RecognisedWord,
  type Run,
  type Table,
} from '../src/index.ts';

const word = (text: string, change: Partial<RecognisedWord> = {}): RecognisedWord => ({
  text,
  box: [400, 100, 440, 112],
  direction: 'rtl',
  confidence: 0.9,
  ...change,
});
const recognised = (...words: RecognisedWord[]): RecognisedText => ({
  languages: ['ar'],
  pages: [
    {
      page: 0,
      width: 595,
      height: 842,
      slant: 1.5,
      direction: 'rtl',
      lines: [{ direction: 'rtl', box: [300, 98, 440, 114], baseline: 110, words }],
      unread: 0,
    },
  ],
});

test('recognised words are as they are typed, with the direction of their letters', () => {
  const right = recognised(
    word('مكتبة'),
    word('Koha', { direction: 'ltr' }),
    word('٢٠٢٣', { direction: 'ltr' }),
  );
  expect(recognisedProblems(right)).toEqual([]);
  const wrong = recognised(
    word('ﻣﻜﺘﺒﺔ'),
    word('Koha'),
    word('\u200Fمكتبة'),
    word('two words', { direction: 'ltr' }),
    word('مكتبة', { confidence: 90 }),
  );
  expect(recognisedProblems(wrong).map((one) => one.replace('page 0, line 0, ', ''))).toEqual([
    'word 0: shapes instead of letters',
    'word 1: direction',
    'word 2: a sign for the direction',
    'word 3: space',
    'word 4: confidence',
  ]);
});

test('a place on the level page leads to the page that lay crooked', () => {
  const page = { width: 600, height: 800, slant: 90 };
  // A quarter turn clockwise around the middle: what was above it is now at its right.
  const [x, y] = onPage(page, [300, 300]);
  expect([x, y].map(Math.round)).toEqual([400, 400]);
  expect(onPage({ ...page, slant: 0 }, [10, 20])).toEqual([10, 20]);
});

const run = (text: string, change: Partial<Run> = {}): Run => ({
  text,
  direction: 'rtl',
  size: 11,
  isBold: false,
  isItalic: false,
  colour: '000000',
  ...change,
});
const paragraph = (...runs: Run[]) =>
  ({ kind: 'paragraph', direction: 'rtl', align: 'start', runs }) as const;
const cell = (text: string, columnSpan = 1, rowSpan = 1) => ({
  columnSpan,
  rowSpan,
  blocks: [paragraph(run(text))],
});
const document = (
  ...blocks: DocumentBlocks['pages'][0]['sections'][0]['blocks']
): DocumentBlocks => ({
  pages: [
    {
      page: 0,
      width: 595,
      height: 842,
      source: 'places',
      sections: [{ columns: 1, direction: 'rtl', blocks }],
      leftOut: [],
      notes: [],
    },
  ],
  pictures: new Map(),
});
const table: Table = {
  kind: 'table',
  direction: 'rtl',
  columns: [0.5, 0.25, 0.25],
  rows: [
    [cell('الصنف', 1, 2), cell('الكمية', 2)],
    [cell('قبل'), cell('بعد')],
  ],
  headRows: 2,
};

test('blocks with a table whose cells cover several places', () => {
  expect(blocksProblems(document(paragraph(run('نص')), table))).toEqual([]);
  expect(textOfBlock(table)).toBe('الصنف\tالكمية\nقبل\tبعد');
  const [head = [], second = []] = table.rows;
  expect(blocksProblems(document({ ...table, rows: [head, [...second, cell('زائد')]] }))).toEqual([
    'page 0, section 0, block 0, row 1: cells',
  ]);
  expect(blocksProblems(document({ ...table, rows: [head, second.slice(1)] }))).toEqual([
    'page 0, section 0, block 0, row 1: a gap',
  ]);
});

test('a picture that is not there, a colour with a sign and an empty list are found', () => {
  const problems = blocksProblems(
    document(
      { kind: 'picture', picture: 1, box: [0, 0, 10, 10] },
      paragraph(run('نص', { colour: '#000' })),
      { kind: 'list', direction: 'rtl', items: [] },
    ),
  );
  expect(problems.map((one) => one.replace('page 0, section 0, ', ''))).toEqual([
    'block 0: no such picture',
    'block 1, run 0: colour',
    'block 2: no items',
  ]);
});
