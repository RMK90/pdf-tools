import { expect, test } from 'vitest';
import {
  blocksProblems,
  onPage,
  recognisedProblems,
  textOfBlock,
  type Cell,
  type DocumentBlocks,
  type Furniture,
  type PageLayout,
  type Paragraph,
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

/** What only a reader that was asked for the layout gives. */
const laidOut = (
  page: Partial<PageLayout> = {},
  more: Partial<DocumentBlocks> = {},
  ...blocks: DocumentBlocks['pages'][0]['sections'][0]['blocks']
): DocumentBlocks => {
  const plain = document(...(blocks.length > 0 ? blocks : [paragraph(run('نص'))]));
  return {
    ...plain,
    pages: plain.pages.map((own) => ({ ...own, layout: { content: [60, 60, 535, 780], ...page } })),
    ...more,
  };
};
const header: Furniture = {
  why: 'header',
  box: [60, 20, 535, 40],
  blocks: [paragraph(run('صفحة '), run('3', { field: 'page', direction: 'ltr' }))],
};

test('a header stands once in the document, and its page number is marked as one', () => {
  expect(blocksProblems(laidOut({ header: 0 }, { furniture: new Map([[0, header]]) }))).toEqual([]);
  expect(blocksProblems(laidOut({ header: 1 }, { furniture: new Map([[0, header]]) }))).toEqual([
    'page 0: no such header',
  ]);
  expect(blocksProblems(laidOut({ footer: 0 }, { furniture: new Map([[0, header]]) }))).toEqual([
    'page 0: no such footer',
  ]);
  const inText = paragraph(run('3', { field: 'page', direction: 'ltr' }));
  expect(blocksProblems(laidOut({}, {}, inText))).toEqual([
    'page 0, section 0, block 0, run 0: a field outside of a header',
  ]);
});

test('a run names a font that the document has', () => {
  const block = paragraph(run('نص', { font: 0 }));
  const font = {
    name: 'Helvetica',
    isSerif: false,
    isMono: false,
    widths: new Map([['a', 0.556]]),
  };
  expect(blocksProblems(laidOut({}, { fonts: new Map([[0, font]]) }, block))).toEqual([]);
  expect(blocksProblems(laidOut({}, {}, block))).toEqual([
    'page 0, section 0, block 0, run 0: no such font',
  ]);
});

const placed: Paragraph = {
  ...paragraph(run('نص')),
  layout: {
    box: [60, 100, 535, 112],
    indentStart: 0,
    indentEnd: 0,
    firstLine: 0,
    before: 6,
    after: 0,
    lineHeight: 13.2,
    lines: 1,
    tabs: [],
  },
};

test('a paragraph has as many stops as it has tabs, each further on than the last', () => {
  const layout = placed.layout as NonNullable<Paragraph['layout']>;
  const signature = {
    ...placed,
    runs: [run('Signature:\tDate:\t', { direction: 'ltr' })],
    layout: {
      ...layout,
      tabs: [
        { at: 200, align: 'start', leader: '_' },
        { at: 320, align: 'start', leader: '_' },
      ],
    },
  } as const;
  expect(blocksProblems(laidOut({}, {}, placed))).toEqual([]);
  expect(blocksProblems(laidOut({}, {}, signature))).toEqual([]);
  const [first] = signature.layout.tabs;
  expect(
    blocksProblems(laidOut({}, {}, { ...signature, layout: { ...layout, tabs: [first] } })),
  ).toEqual(['page 0, section 0, block 0: tabs']);
  expect(
    blocksProblems(laidOut({}, {}, { ...signature, layout: { ...layout, tabs: [first, first] } })),
  ).toEqual(['page 0, section 0, block 0: tabs']);
  expect(
    blocksProblems(laidOut({}, {}, { ...placed, layout: { ...layout, before: NaN } })),
  ).toEqual(['page 0, section 0, block 0: layout']);
});

test('a table that keeps its look says the height of every row and the four sides of every cell', () => {
  const side = { width: 0.5, colour: '000000', style: 'solid' } as const;
  const look: NonNullable<Cell['look']> = {
    fill: 'd9d9d9',
    borders: { top: side, bottom: side, start: undefined, end: undefined },
    padding: { top: 2, bottom: 2, start: 5, end: 5 },
    vertical: 'middle',
  };
  const own = {
    ...table,
    layout: { box: [60, 100, 535, 140], rowHeights: [20, 20] },
    rows: table.rows.map((cells) => cells.map((one) => ({ ...one, look }))),
  } as const;
  expect(blocksProblems(laidOut({}, {}, own))).toEqual([]);
  expect(
    blocksProblems(laidOut({}, {}, { ...own, layout: { ...own.layout, rowHeights: [20] } })),
  ).toEqual(['page 0, section 0, block 0: row heights']);
  const wrong = {
    ...own,
    rows: [
      own.rows[0]?.map((one) => ({ ...one, look: { ...look, fill: 'grey' } })) ?? [],
      own.rows[1] ?? [],
    ],
  };
  expect(blocksProblems(laidOut({}, {}, wrong))).toEqual([
    'page 0, section 0, block 0, row 0: colour',
    'page 0, section 0, block 0, row 0: colour',
  ]);
});

test('a drawn line is a block without text', () => {
  const rule = { kind: 'rule', box: [60, 100, 535, 101], width: 1, colour: '1f4e79' } as const;
  expect(textOfBlock(rule)).toBe('');
  expect(blocksProblems(laidOut({}, {}, rule))).toEqual([]);
  expect(blocksProblems(laidOut({}, {}, { ...rule, colour: 'blue' }))).toEqual([
    'page 0, section 0, block 0: colour',
  ]);
});
