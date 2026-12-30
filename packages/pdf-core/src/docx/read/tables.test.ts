import type { Box, Letter } from '@pdf-tools/reading';
import { describe, expect, test } from 'vitest';
import { faultsIn, piecesOn, tablesInDocument, type ReadTable } from './tables.ts';

/** A text of letters of 5 points each, from "left". Upright, "left" is its middle and "y" where it begins. */
const say = (text: string, left: number, y: number, isUpright = false): Letter[] =>
  Array.from(text).map((letter, at) => {
    // An upright text runs from the bottom up, and its letters are given as if the page was turned.
    const [x, base] = isUpright ? [-y + at * 5, left + 3] : [left + at * 5, y];
    return {
      ...{ text: letter, left: x, right: x + 5, top: base - 8, bottom: base + 2 },
      ...{ baseline: base, size: 10, turn: isUpright ? -90 : 0, isFirst: at === 0 },
    };
  });
const row = (y: number, ...texts: readonly string[]) =>
  texts.flatMap((text, at) => {
    const isFigure = /^\d/.test(text);
    return say(text, at * 100 + (isFigure ? 80 - text.length * 5 : 0), y);
  });
const tableOf = (...rows: readonly (readonly string[])[]): ReadTable => ({
  cells: rows.flatMap((texts, at) =>
    texts.map((text, column) => ({ row: at, column, rowSpan: 1, text })),
  ),
});
const across = (y: number): Box => [-5, y, 300, y + 0.5];
const faults = (table: ReadTable, letters: readonly Letter[], rules: readonly Box[] = []) =>
  faultsIn([table], piecesOn({ letters, rules }));

const rows = [
  ['Item', 'Days', 'Sum'],
  ['Hall', '5', '600.00'],
  ['Garden', '2', '161.00'],
  ['Meals', '4', '240.50'],
];
const letters = rows.flatMap((texts, at) => row(100 + at * 20, ...texts));
const NONE = { lostRows: 0, lostCells: 0, joinedRows: 0 };

describe('rows and cells of a table, counted against the page', () => {
  test('are all there', () => {
    expect(faults(tableOf(...rows), letters)).toEqual(NONE);
  });

  test('a total below the table is a row that is lost', () => {
    const total = row(180, '', 'Total', '1,001.50');
    expect(faults(tableOf(...rows), [...letters, ...total])).toEqual({ ...NONE, lostRows: 1 });
    expect(faults(tableOf(...rows, ['', 'Total', '1,001.50']), [...letters, ...total])).toEqual(
      NONE,
    );
    // Two of them.
    const more = row(200, 'Paid', '', '1,001.50');
    expect(faults(tableOf(...rows), [...letters, ...total, ...more]).lostRows).toBe(2);
  });

  test('a row in the middle and one at the top are, too', () => {
    const [head = [], first = [], ...others] = rows;
    expect(faults(tableOf(head, ...others), letters).lostCells).toBe(3);
    expect(faults(tableOf(first, ...others), letters).lostRows).toBe(0);
    const years = row(80, 'Year', '2025', '2026');
    expect(faults(tableOf(...rows), [...letters, ...years]).lostRows).toBe(1);
  });

  test('a text or a note below the table is none', () => {
    for (const below of [
      say('Please pay within 30 days after the end of your stay.', 0, 180),
      row(180, 'Page', '', '7').filter(({ text }) => text !== '7'),
      row(260, '', 'Total', '1,001.50'),
      say('12', 40, 180),
    ])
      expect(faults(tableOf(...rows), [...letters, ...below])).toEqual(NONE);
  });

  test('an upright name in the table that no cell has', () => {
    const name = say('Summer', 150, 158, true);
    expect(faults(tableOf(...rows), [...letters, ...name]).lostCells).toBe(1);
    const [head = [], ...others] = rows;
    expect(faults(tableOf([...head, 'Summer'], ...others), [...letters, ...name])).toEqual(NONE);
  });

  test('two rows in one, with a line between them', () => {
    const [head = [], first = [], ...others] = rows;
    const joined = tableOf(
      head.map((text, at) => `${text} ${first[at] ?? ''}`),
      ...others,
    );
    expect(faults(joined, letters, [across(108)])).toEqual({ ...NONE, joinedRows: 1 });
    expect(faults(joined, letters, [across(95), across(175)])).toEqual(NONE);
    expect(faults(tableOf(...rows), letters, [across(108)])).toEqual(NONE);
  });
});

test('the tables of a Word file, with the page on which each begins', () => {
  const cell = (text: string, more = '') =>
    `<w:tc><w:tcPr>${more}</w:tcPr><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:tc>`;
  const xml =
    '<w:document><w:p><w:bookmarkStart w:id="1" w:name="Page_2"/></w:p><w:tbl>' +
    `<w:tr>${cell('a', '<w:vMerge w:val="restart"/>')}${cell('b', '<w:gridSpan w:val="2"/>')}${cell('c')}</w:tr>` +
    `<w:tr>${cell('', '<w:vMerge/>')}${cell('d')}${cell('e')}${cell('f')}</w:tr>` +
    '</w:tbl></w:document>';
  expect([...tablesInDocument(xml)]).toEqual([
    [
      1,
      [
        {
          cells: [
            { row: 0, column: 0, rowSpan: 2, text: 'a ' },
            { row: 0, column: 1, rowSpan: 1, text: 'b ' },
            { row: 0, column: 3, rowSpan: 1, text: 'c ' },
            { row: 1, column: 1, rowSpan: 1, text: 'd ' },
            { row: 1, column: 2, rowSpan: 1, text: 'e ' },
            { row: 1, column: 3, rowSpan: 1, text: 'f ' },
          ],
        },
      ],
    ],
  ]);
});

test('a table with the mark of a page in its first cell is of that page', () => {
  const mark = (page: number) => `<w:bookmarkStart w:id="1" w:name="Page_${String(page)}"/>`;
  const table = (text: string, before = '') =>
    `<w:tbl><w:tr><w:tc><w:p>${before}<w:r><w:t>${text}</w:t></w:r></w:p></w:tc></w:tr></w:tbl>`;
  const xml = `<w:document><w:p>${mark(1)}</w:p>${table('one')}${table('two', mark(2))}</w:document>`;
  const texts = [...tablesInDocument(xml)].map(([page, tables]) => [
    page,
    tables.map(({ cells }) => cells.map(({ text }) => text.trim()).join()),
  ]);
  expect(texts).toEqual([
    [0, ['one']],
    [1, ['two']],
  ]);
});

test('a number with room between its thousands is the one that a sheet shows with a comma', () => {
  const page = [...rows, ['Beds', '1 700.00', '1']];
  const own = page.flatMap((texts, at) => row(100 + at * 20, ...texts));
  const inFile = (last: string) => tableOf(...rows, ['Beds', last, '1']);
  expect(faults(inFile('1,700.00'), own)).toEqual(NONE);
  expect(faults(inFile('1 700.00'), own)).toEqual(NONE);
  expect(faults(inFile('700.00'), own).lostCells).toBe(1);
});

test('a raised mark may stand apart from its number in the cell, but the number must be there', () => {
  // Beside the "4" of the last row, which ends at 180.
  const mark = say('b', 180, 156).map((one) => ({ ...one, right: one.left + 3, size: 6 }));
  const inFile = (days: string) => tableOf(...rows.slice(0, 3), ['Meals', days, '240.50']);
  expect(faults(inFile('b 4'), [...letters, ...mark])).toEqual(NONE);
  expect(faults(inFile('b'), [...letters, ...mark]).lostCells).toBe(1);
});

test('the number of an item, which Word writes itself, is not lost', () => {
  const inFile = tableOf(...rows.slice(0, 3), ['Meals', '', '240.50']);
  const page = piecesOn({ letters, rules: [] });
  expect(faultsIn([inFile], page).lostCells).toBe(1);
  expect(faultsIn([inFile], page, ['4.'])).toEqual(NONE);
});

test('a table is not looked for by an item, whose number is not in its cell', () => {
  const item = (text: string) =>
    `<w:tc><w:p><w:pPr><w:numPr><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>${text}</w:t></w:r></w:p></w:tc>`;
  const cell = (text: string) => `<w:tc><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:tc>`;
  const xml = `<w:tbl><w:tr>${cell('Item')}${cell('Days')}</w:tr><w:tr>${item('Check if')}${cell('5')}</w:tr></w:tbl>`;
  // Far below the table, the page says the same words once more, without a number.
  const page = piecesOn({
    letters: [
      ...row(100, 'Item', 'Days'),
      ...row(120, '(6) Check if', '5'),
      ...row(160, 'Wages', '1a'),
      ...row(200, 'Check if', '7'),
    ],
    rules: [],
  });
  expect(faultsIn(tablesInDocument(xml).get(0) ?? [], page, ['(6)'])).toEqual(NONE);
});

test('a word that goes on in the next line of its cell is there with its hyphen or without', () => {
  const [, ...others] = rows;
  const page = [
    ...say('Item', 0, 100),
    ...say('Sub-', 60, 102),
    ...say('District', 60, 114),
    ...say('Sum', 200, 100),
    ...others.flatMap((texts, at) => row(120 + at * 20, ...texts)),
  ];
  expect(faults(tableOf(['Item', 'Sub-District', 'Sum'], ...others), page)).toEqual(NONE);
  expect(faults(tableOf(['Item', 'District', 'Sum'], ...others), page).lostCells).toBe(1);
});
