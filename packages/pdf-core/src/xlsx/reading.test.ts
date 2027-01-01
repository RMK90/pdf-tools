import * as mupdf from 'mupdf';
import { scannedTables, type RecognisedLine, type RecognisedPage } from '@pdf-tools/reading';
import { afterEach, describe, expect, test } from 'vitest';
import { blocksPdf } from '../../../../fixtures/blocks.ts';
import { opened } from '../../../../fixtures/broken-arabic.ts';
import { PdfBuilder } from '../../../../fixtures/builder.ts';
import { excelPages, excelPdf } from '../../../../fixtures/excel.ts';
import { hardPages, hardPdf } from '../../../../fixtures/hard-to-read.ts';
import { scannedPdf } from '../../../../fixtures/images.ts';
import { readXlsx, shownNumber, type ReadSheet } from './read/workbook.ts';
import { TablesReading } from './reading.ts';
import type { ExcelWish } from './report.ts';

const open: TablesReading[] = [];
afterEach(() => {
  for (const reading of open.splice(0)) reading.close();
});
function readingOf(file: Uint8Array): TablesReading {
  const reading = new TablesReading(mupdf, () => opened(file));
  open.push(reading);
  return reading;
}
const NAME = 'Page {page}';
async function made(
  file: Uint8Array,
  what: ExcelWish['what'] = 'tables',
  more: Partial<ExcelWish> = {},
) {
  const result = await readingOf(file).write({ what, name: NAME, ...more });
  if (result.outcome !== 'done') throw new Error('No file');
  return { result, sheets: await readXlsx(result.file) };
}
/** The rows of a sheet, as a program shows them, with "#" before what is a number. */
function rowsOf(sheet: ReadSheet | undefined): string[] {
  const rows = new Map<string, string[]>();
  for (const [place, cell] of sheet?.cells ?? []) {
    const row = place.replace(/^[A-Z]+/, '');
    const text =
      cell.kind === 'text'
        ? cell.text
        : cell.kind === 'number'
          ? `#${shownNumber(cell.value, cell.format)}`
          : 'formula';
    rows.set(row, [...(rows.get(row) ?? []), text]);
  }
  return [...rows.values()].map((cells) => cells.join(' | '));
}

const { first, form, numbers, scan, table, unreadable } = excelPages;
const pages = {
  tables: [first, numbers],
  unsure: [table],
  scans: [scan],
  forms: [form],
  unreadable: [unreadable],
};

describe('what is said before the work', () => {
  test('the pages with tables, and those of which the file has nothing', () => {
    const look = readingOf(excelPdf()).look(60_000);
    expect(look).toEqual({ ...pages, readable: 6, looked: 7, isDone: true });
  });

  test('a page at a time, each call from where the last one ended', () => {
    const reading = readingOf(excelPdf());
    const looks = Array.from({ length: 8 }, () => reading.look(0));
    expect(looks.map(({ looked }) => looked)).toEqual([1, 2, 3, 4, 5, 6, 7, 7]);
    expect(looks.map(({ isDone }) => isDone)).toEqual([...Array<boolean>(7).fill(false), true]);
    expect(looks.at(-1)).toMatchObject(pages);
    // What was said once stays true.
    for (const [at, { tables }] of looks.entries())
      expect(looks[at + 1]?.tables.slice(0, tables.length) ?? tables).toEqual(tables);
  });
});

describe('a sheet for each table', () => {
  test('in English', async () => {
    const { result, sheets } = await made(excelPdf());
    expect(result).toMatchObject({ ...pages, sheets: 3, differs: [] });
    expect(sheets.map(({ name }) => name)).toEqual(['Page 1', 'Page 7', 'Page 7 (2)']);
    expect(sheets.map(({ isFromRight }) => isFromRight)).toEqual([false, false, false]);
    expect(rowsOf(sheets[0])).toEqual(['Month | Visitors', 'March | #4210', 'April | #3975']);
    expect(rowsOf(sheets[1])).toEqual([
      'Item | 2026 | Change',
      'Books | #1,234.50 | #12.5%',
      'Rooms | #980.00 | #-3.0%',
      'Lamps | #45.75 | #0.4%',
    ]);
    expect(sheets[1]?.frozen).toBe(1);
    expect(rowsOf(sheets[2])).toEqual([
      'Code | Name | Bought | Phone',
      '0071 | =SUM(A1) | #2026-12-30 | 5550101',
      '0072 | +plus | #2026-01-05 | 5550102',
      '0113 | @home | #2025-11-28 | 5550199',
    ]);
  });

  test('in Arabic from the right, with its digits as numbers', async () => {
    const { result, sheets } = await made(excelPdf({ isArabic: true }));
    expect(result).toMatchObject({ ...pages, sheets: 3, differs: [] });
    expect(sheets.map(({ isFromRight }) => isFromRight)).toEqual([true, true, true]);
    expect(sheets[1]?.cells.get('A2')).toEqual({ kind: 'text', text: 'الكتب' });
    expect(rowsOf(sheets[1])).toEqual([
      'البند | ٢٠٢٦ | التغير',
      'الكتب | #1,234.50 | #12.5%',
      'القاعات | #980.00 | #-3.0%',
      'المصابيح | #45.75 | #0.4%',
    ]);
    // In an Arabic line the parts of a date that stand like this are read from the right.
    expect(rowsOf(sheets[2])[1]).toBe('0071 | =SUM(A1) | #30-12-2026 | 5550101');
  });

  test('the same after a look as without one, and again', async () => {
    const reading = readingOf(excelPdf());
    reading.look(0);
    for (const what of ['tables', 'rows', 'tables'] as const)
      expect(await reading.write({ what, name: NAME })).toMatchObject({ ...pages, differs: [] });
  });
});

test('all tables on one sheet', async () => {
  for (const isArabic of [false, true]) {
    const file = excelPdf({ isArabic });
    const { result, sheets } = await made(file, 'tables', { together: 'All tables' });
    expect(result).toMatchObject({ ...pages, sheets: 1, differs: [] });
    expect(sheets).toHaveLength(1);
    expect(sheets[0]).toMatchObject({ name: 'All tables', isFromRight: isArabic });
    const rows = rowsOf(sheets[0]);
    expect(rows).toHaveLength(14);
    expect(rows.filter((row) => row.startsWith('Page'))).toEqual([
      'Page 1',
      'Page 7',
      'Page 7 (2)',
    ]);
  }
});

describe('every page as rows', () => {
  test('has a sheet for each page with text, and each line in a row', async () => {
    const { result, sheets } = await made(excelPdf(), 'rows');
    expect(result.differs).toEqual([]);
    expect(sheets.map(({ name }) => name)).toEqual(
      [1, 2, 3, 4, 6, 7].map((at) => `Page ${String(at)}`),
    );
    // What looked like a table and is no sheet of its own has its columns here.
    expect(rowsOf(sheets[2]).slice(-5)).toEqual([
      'Day | Room | Who comes',
      'Monday | Reading room | Schools',
      'Tuesday | Garden room | Parents',
      'Thursday | Reading room | Students',
      'Friday | Hall | Everyone',
    ]);
    expect([...(sheets[2]?.cells.keys() ?? [])].slice(-3)).toEqual(['A6', 'B6', 'C6']);
  });

  test('in Arabic too', async () => {
    const { result, sheets } = await made(excelPdf({ isArabic: true }), 'rows');
    expect(result.differs).toEqual([]);
    expect(sheets[0]?.isFromRight).toBe(true);
    expect(rowsOf(sheets.at(-1))).toContain('الكتب | #1,234.50 | #12.5%');
  });

  test('with a number whose comma the font names a low quotation mark', async () => {
    const page = hardPages.find(({ name }) => name === 'low-marks');
    if (page === undefined) throw new Error('No such page');
    const { result, sheets } = await made(hardPdf(page), 'rows');
    expect(result.differs).toEqual([]);
    expect(rowsOf(sheets[0])).toContain('المجموع | #1328.9');
  });
});

describe('no file', () => {
  const nothing = (file: Uint8Array, what: ExcelWish['what'] = 'tables') =>
    readingOf(file).write({ what, name: NAME });
  const text = () => {
    const pdf = new PdfBuilder();
    pdf.addPage({ text: ['A letter without any table, in one line.'] });
    return pdf.build();
  };
  const empty = () => {
    const pdf = new PdfBuilder();
    pdf.addPage({ text: [] });
    return pdf.build();
  };

  test('of a file without a table, but its rows', async () => {
    expect(await nothing(text())).toEqual({ outcome: 'nothing', why: 'tables' });
    expect(await nothing(text(), 'rows')).toMatchObject({ outcome: 'done', sheets: 1 });
  });

  test('of a scan and of an empty page', async () => {
    for (const what of ['tables', 'rows'] as const) {
      expect(await nothing(scannedPdf(1), what)).toEqual({ outcome: 'nothing', why: 'pictures' });
      expect(await nothing(empty(), what)).toEqual({ outcome: 'nothing', why: 'empty' });
    }
  });
});

test('says how far it is, never back', async () => {
  const shares: number[] = [];
  const reading = readingOf(blocksPdf({ isArabic: false, isTagged: true }));
  await reading.write({ what: 'rows', name: NAME }, (share) => shares.push(share));
  expect(shares).toEqual([...new Set(shares)].sort((a, b) => a - b));
  expect(shares.at(-1)).toBe(1);
});

/** A price list on paper: what was read from its picture, with the lines that are drawn on it. */
const prices = [
  ['Item', '2025', '2026'],
  ['Copper', '104.5', '1,204'],
  ['Nickel', '98.1', '87'],
  ['Tin', '12', '15.5'],
];
function listPage(page: number, rows: readonly (readonly string[])[] = prices): RecognisedPage {
  const line = ([name = '', ...figures]: readonly string[], at: number): RecognisedLine[] =>
    [name, ...figures].map((text, column) => {
      const [left, baseline] = [60 + column * 120, 105 + at * 20];
      const box = [left, baseline - 7, left + text.length * 5, baseline + 1] as const;
      const word = { text, box, direction: 'ltr' as const, confidence: 0.9 };
      return { box, baseline, direction: 'ltr' as const, words: [word] };
    });
  return {
    ...{ page, width: 595, height: 842, slant: 0, direction: 'ltr', unread: 0 },
    lines: rows.flatMap(line),
    drawnLines: [
      ...[92, 112, 96 + rows.length * 20].map((y) => [50, y, 400, y + 1] as const),
      ...[170, 290].map((x) => [x, 92, x + 1, 96 + rows.length * 20] as const),
    ],
  };
}

describe('pages that were read from their pictures', () => {
  const written = async (what: ExcelWish['what'], pages: readonly RecognisedPage[]) => {
    const reading = new TablesReading(mupdf, () => opened(scannedPdf(2)), pages, scannedTables);
    open.push(reading);
    return reading.write({ what, name: NAME });
  };
  const wanted = [
    'Item | #2025 | #2026',
    'Copper | #104.5 | #1,204',
    'Nickel | #98.1 | #87',
    'Tin | #12 | #15.5',
  ];

  test.each(['tables', 'rows'] as const)('%s: numbers, and no page that differs', async (what) => {
    const result = await written(what, [listPage(1)]);
    if (result.outcome !== 'done') throw new Error('No file');
    expect(result).toMatchObject({ scans: [0], tables: [1], unsure: [], differs: [] });
    const [sheet] = await readXlsx(result.file);
    expect(sheet?.name).toBe('Page 2');
    expect(rowsOf(sheet)).toEqual(wanted);
  });

  test('a misread sign, a loss and a share: cells that the check finds on the page', async () => {
    const rows = [
      ['Quarter', 'Result', 'Change'],
      ['Ql', '310.75', '4.5%'],
      ['Q2', '(150.25)', '-2.0%'],
      ['Q3', '402.30', '23,1%'],
      ['Q4', '297.60', '34.0%'],
    ];
    const result = await written('tables', [listPage(1, rows)]);
    if (result.outcome !== 'done') throw new Error('No file');
    expect(result.differs).toEqual([]);
    const [sheet] = await readXlsx(result.file);
    expect(rowsOf(sheet)).toEqual([
      'Quarter | Result | Change',
      'Q1 | #310.75 | #4.5%',
      'Q2 | #(150.25) | #-2.0%',
      'Q3 | #402.30 | #23.1%',
      'Q4 | #297.60 | #34.0%',
    ]);
  });

  test('one on which there was nothing to read stays a picture', async () => {
    const nothing = { ...listPage(0), lines: [], drawnLines: [] };
    expect(await written('tables', [nothing])).toEqual({ outcome: 'nothing', why: 'pictures' });
  });
});
