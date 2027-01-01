import type { Letter, PageText, Table } from '@pdf-tools/reading';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { describe, expect, test, vi } from 'vitest';
import { makerOf } from '../docx/made.ts';
import { checkXlsx, seenOn } from './read/check.ts';
import { readXlsx, shownNumber } from './read/workbook.ts';
import { namesOf } from './write/names.ts';
import { isWorthASheet, partsWithin, sheetOfLines, sheetOfTable } from './write/sheet.ts';
import { columnName, writeXlsx } from './write/write.ts';

const { table, cell, says, list } = makerOf('ltr');
const arabic = makerOf('rtl');
const PAGE = 'Page {page}';

const written = (tables: readonly Table[], words = PAGE) =>
  writeXlsx(
    tables.map((own, page) => sheetOfTable(page, own)),
    words,
  );
const read = async (tables: readonly Table[]) => readXlsx(written(tables).file);
/** What a page shows whose letters are those of a table. */
const seenOf = (text: string) => ({
  text,
  numbers: text.replace(/[.,]/g, '_').replace(/[^\d_]/g, '#'),
});

const differencesOf = async (...given: Parameters<typeof checkXlsx>) =>
  (await checkXlsx(...given)).differs;

const prices = table(
  [0.5, 0.25, 0.25],
  1,
  ['Item', '2023', 'Change'],
  ['Bread & butter', '1,234.50', '12.5%'],
  ['Milk', '99.00', '-3.0%'],
);

describe('the file', () => {
  test('has the text and the numbers of a table, each in its place', async () => {
    const [sheet] = await read([prices]);
    expect(sheet?.name).toBe('Page 1');
    expect(Object.fromEntries(sheet?.cells ?? [])).toEqual({
      A1: { kind: 'text', text: 'Item' },
      B1: { kind: 'text', text: '2023' },
      C1: { kind: 'text', text: 'Change' },
      A2: { kind: 'text', text: 'Bread & butter' },
      B2: { kind: 'number', value: '1234.50', format: '#,##0.00' },
      C2: { kind: 'number', value: '0.125', format: '0.0%' },
      A3: { kind: 'text', text: 'Milk' },
      B3: { kind: 'number', value: '99.00', format: '0.00' },
      C3: { kind: 'number', value: '-0.030', format: '0.0%' },
    });
    expect(written([prices]).numbers).toBe(4);
  });

  /** WebKit takes over each blob of a worker, and each part that is read of one, on the thread of the page. */
  test('of many sheets is made and read in a few pieces', async () => {
    const sheets = Array.from({ length: 300 }, () => prices);
    const Real = Blob;
    let made = 0;
    class Counted extends Real {
      constructor(...given: ConstructorParameters<typeof Blob>) {
        super(...given);
        made++;
      }
    }
    vi.stubGlobal('Blob', Counted);
    const read = vi.spyOn(Real.prototype, 'arrayBuffer');
    try {
      const { file } = written(sheets);
      expect(made).toBeLessThan(5);
      expect(await readXlsx(file)).toHaveLength(300);
      expect(read.mock.calls.length).toBeLessThan(5);
    } finally {
      read.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  test('has a head in bold that stays in view, and sheets from the left', async () => {
    const [sheet] = await read([prices]);
    expect(sheet).toMatchObject({ frozen: 1, isFromRight: false });
    expect([...(sheet?.bold ?? [])]).toEqual(['A1', 'B1', 'C1']);
  });

  test('freezes nothing without a head', async () => {
    const [sheet] = await read([table([0.5, 0.5], 0, ['a', 'b'], ['c', 'd'])]);
    expect(sheet?.frozen).toBe(0);
    expect(sheet?.bold.size).toBe(0);
  });

  test('runs from the right where the table does, with its first column there', async () => {
    const own = arabic.table([0.5, 0.5], 1, ['البند', 'السعر'], ['خبز', '١٬٢٣٤٫٥']);
    const [sheet] = await read([own]);
    expect(sheet?.isFromRight).toBe(true);
    expect(sheet?.cells.get('A1')).toEqual({ kind: 'text', text: 'البند' });
    expect(sheet?.cells.get('B2')).toEqual({ kind: 'number', value: '1234.5', format: '#,##0.0' });
  });

  test('merges cells over several rows and columns', async () => {
    const own = table(
      [0.4, 0.3, 0.3],
      2,
      [cell('Name', 1, 2), cell('Years', 2)],
      ['Before', 'After'],
      ['One', '1', '2'],
    );
    const [sheet] = await read([own]);
    expect(sheet?.merged).toEqual(['A1:A2', 'B1:C1']);
    expect(sheet?.cells.get('B2')).toEqual({ kind: 'text', text: 'Before' });
    expect(sheet?.cells.get('C3')).toMatchObject({ value: '2' });
    expect(sheet?.frozen).toBe(2);
  });

  test('never has a formula, whatever a text begins with', async () => {
    const texts = ['=1+1', '+A1', '-A1', '@SUM(A1)', '=HYPERLINK("http://example.org")', '=cmd|x'];
    const { file } = written([table([0.5, 0.5], 0, ...texts.map((text) => [text, 'x']))]);
    const parts = unzipSync(new Uint8Array(await file.arrayBuffer()));
    const sheet = strFromU8(parts['xl/worksheets/sheet1.xml'] ?? new Uint8Array());
    expect(sheet).not.toMatch(/<f[ >/]/);
    const [own] = await readXlsx(file);
    for (const [at, text] of texts.entries())
      expect(own?.cells.get(`A${String(at + 1)}`)).toEqual({ kind: 'text', text });
    // They also stay text when somebody edits them.
    expect(strFromU8(parts['xl/styles.xml'] ?? new Uint8Array())).toContain('quotePrefix="1"');
  });

  test('keeps lines of a cell, and leaves out signs that XML has no place for', async () => {
    const two = { columnSpan: 1, rowSpan: 1, blocks: [says('One'), list(['1.', 'Two'])] };
    const own = table([0.5, 0.5], 0, [two, 'a\u0000b\u0008c'], ['_x0041_ <b>', 'soft\u00ADly']);
    const [sheet] = await read([own]);
    expect(sheet?.cells.get('A1')).toEqual({ kind: 'text', text: 'One\n1. Two' });
    expect(sheet?.cells.get('B1')).toEqual({ kind: 'text', text: 'abc' });
    expect(sheet?.cells.get('A2')).toEqual({ kind: 'text', text: '_x0041_ <b>' });
    expect(sheet?.cells.get('B2')).toEqual({ kind: 'text', text: 'softly' });
  });

  test('has a small number of a note as text, with what it stands behind', async () => {
    const note = { ...cell('1,234.5'), blocks: [says('1,234.5', { text: '1', size: 6 })] };
    const [sheet] = await read([table([0.5, 0.5], 0, ['a', note], ['b', '2.5'])]);
    expect(sheet?.cells.get('B1')).toEqual({ kind: 'text', text: '1,234.51' });
    expect(sheet?.cells.get('B2')).toMatchObject({ kind: 'number' });
  });
});

describe('the limits of the format', () => {
  test('names have at most 31 signs, none that are forbidden, and each is there once', () => {
    expect(namesOf([2, 2, 9, 2], PAGE)).toEqual(['Page 3', 'Page 3 (2)', 'Page 10', 'Page 3 (3)']);
    expect(namesOf([0], 'صفحة {page}')).toEqual(['صفحة 1']);
    expect(namesOf([0], "'[a]:*?/\\ {page}'")).toEqual(['a 1']);
    const long = namesOf([99, 99], `${'x'.repeat(28)} {page}`);
    expect(long).toEqual(['100', '100 (2)']);
    for (const name of [...long, ...namesOf([1_048_575], PAGE)])
      expect(name.length).toBeLessThanOrEqual(31);
  });

  test('columns are named as the format does', () => {
    expect([0, 25, 26, 701, 702, 16_383].map(columnName)).toEqual([
      'A',
      'Z',
      'AA',
      'ZZ',
      'AAA',
      'XFD',
    ]);
  });

  test('a table that is too long or too wide goes on in the next sheet', async () => {
    const own = table(
      [0.4, 0.3, 0.3],
      1,
      ['h1', 'h2', 'h3'],
      [cell('a', 1, 2), 'b', '1,000'],
      ['c', '2,000.5'],
    );
    const limits = { rows: 2, columns: 2, signs: 32_767 };
    const parts = partsWithin(sheetOfTable(0, own), limits);
    expect(parts.map(({ from }) => from)).toEqual([
      [0, 0],
      [0, 2],
      [2, 0],
      [2, 2],
    ]);
    const { file, places } = writeXlsx([sheetOfTable(0, own)], PAGE, limits);
    const sheets = await readXlsx(file);
    expect(sheets.map(({ name }) => name)).toEqual([
      'Page 1',
      'Page 1 (2)',
      'Page 1 (3)',
      'Page 1 (4)',
    ]);
    // A cell over the end is cut there, and what a number is was decided for the whole table.
    expect(sheets[0]?.merged).toEqual([]);
    expect(sheets[1]?.cells.get('A2')).toMatchObject({ kind: 'number', value: '1000' });
    const seen = () => seenOf('h1|h2|h3|a|b|1,000|c|2,000.5');
    expect(await differencesOf(file, [{ page: 0, table: own }], places, seen)).toEqual([]);
  });

  test('a cell takes so many signs, and the check says that the rest is not there', async () => {
    const long = `${'a'.repeat(9)}😀`;
    const own = table([0.5, 0.5], 0, [long, 'b'], ['c', 'd']);
    const limits = { rows: 100, columns: 100, signs: 10 };
    const { file, places } = writeXlsx([sheetOfTable(0, own)], PAGE, limits);
    const [sheet] = await readXlsx(file);
    expect(sheet?.cells.get('A1')).toEqual({ kind: 'text', text: 'a'.repeat(9) });
    const found = await differencesOf(file, [{ page: 0, table: own }], places, () =>
      seenOf(`${long}bcd`),
    );
    expect(found).toMatchObject([{ page: 0, cells: 1 }]);
  });
});

describe('all tables on one sheet', () => {
  const milk = table([0.5, 0.5], 1, ['Item', 'Sum'], ['Milk', '5.50']);
  const sheets = [
    ...[prices, milk].map((own) => sheetOfTable(0, own)),
    sheetOfTable(3, arabic.table([0.5, 0.5], 1, ['البند', 'السعر'], ['خبز', '٥٫٥'])),
  ];
  const together = (limits?: Parameters<typeof writeXlsx>[2]) =>
    writeXlsx(sheets, PAGE, limits, 'All tables');

  test('stand below each other, with an empty row and the page between them', async () => {
    const { file, numbers } = together();
    const [sheet, ...others] = await readXlsx(file);
    expect(others).toEqual([]);
    expect(sheet).toMatchObject({ name: 'All tables', isFromRight: false, frozen: 0 });
    const first = [...(sheet?.cells ?? [])].filter(([place]) => place.startsWith('A'));
    expect(first.map(([place, cell]) => [place, cell.kind === 'text' ? cell.text : ''])).toEqual([
      ['A1', 'Page 1'],
      ['A2', 'Item'],
      ['A3', 'Bread & butter'],
      ['A4', 'Milk'],
      ['A6', 'Page 1 (2)'],
      ['A7', 'Item'],
      ['A8', 'Milk'],
      ['A10', 'Page 4'],
      ['A11', 'البند'],
      ['A12', 'خبز'],
    ]);
    expect(sheet?.cells.get('B12')).toMatchObject({ kind: 'number', value: '5.5' });
    expect(numbers).toBe(6);
  });

  test('go on in a second sheet where one is full, and none is cut', async () => {
    const { file } = together({ rows: 9, columns: 50, signs: 100 });
    const read = await readXlsx(file);
    expect(read.map(({ name, cells }) => [name, [...cells.keys()].at(-1)])).toEqual([
      ['All tables', 'B8'],
      ['All tables (2)', 'B3'],
    ]);
  });

  test('and the check finds what is wrong there', async () => {
    const wanted = [prices, milk].map((own) => ({ page: 0, table: own }));
    const seen = () =>
      seenOf('Item|2023|Change|Bread & butter|1,234.50|12.5%|Milk|99.00|-3.0%|Item|Sum|Milk|5.50');
    const { file, places } = writeXlsx(sheets.slice(0, 2), PAGE, undefined, 'All tables');
    expect(await differencesOf(file, wanted, places, seen)).toEqual([]);
    const parts = unzipSync(new Uint8Array(await file.arrayBuffer()));
    const sheet = 'xl/worksheets/sheet1.xml';
    for (const [from, to] of [
      ['<v>5.50</v>', '<v>6.50</v>'],
      ['r="A8"', 'r="A9"'],
      [/<c r="A6".*?<\/c>/, ''],
    ] as const) {
      const xml = strFromU8(parts[sheet] ?? new Uint8Array());
      expect(xml.replace(from, to)).not.toBe(xml);
      const changed = new Blob([zipSync({ ...parts, [sheet]: strToU8(xml.replace(from, to)) })]);
      const [found] = await differencesOf(changed, wanted, places, seen);
      expect(found?.cells).toBeGreaterThan(0);
    }
  });
});

test('a frame around a text, one row or one column are no table', () => {
  expect(isWorthASheet(prices)).toBe(true);
  expect(isWorthASheet(table([1], 0, ['a'], ['b'], ['c']))).toBe(false);
  expect(isWorthASheet(table([0.5, 0.5], 0, ['a', 'b']))).toBe(false);
  expect(isWorthASheet(table([0.5, 0.5], 0, ['a', ''], ['', 'b']))).toBe(false);
});

describe('the check', () => {
  const PLACE = { of: 0, from: [0, 0], sheet: 0, at: 0, title: undefined } as const;
  const text = 'Item|2023|Change|Bread & butter|1,234.50|12.5%|Milk|99.00|-3.0%';
  const check = async (file: Blob, own = prices, seen = seenOf(text)) =>
    (await checkXlsx(file, [{ page: 0, table: own }], [PLACE], () => seen)).differs;
  const changed = async (part: string, how: (xml: string) => string) => {
    const parts = unzipSync(new Uint8Array(await written([prices]).file.arrayBuffer()));
    const xml = strFromU8(parts[part] ?? new Uint8Array());
    expect(how(xml)).not.toBe(xml);
    return new Blob([zipSync({ ...parts, [part]: strToU8(how(xml)) })]);
  };
  const SHEET = 'xl/worksheets/sheet1.xml';

  test('finds nothing in a file as it was written', async () => {
    expect(await check(written([prices]).file)).toEqual([]);
  });

  test.each([
    ['a number that lost its point', SHEET, '1234.50', '123450'],
    ['another number', SHEET, '99.00', '98.00'],
    ['a number without its minus', SHEET, '-0.030', '0.030'],
    ['a cell in another place', SHEET, 'r="A3"', 'r="A4"'],
    ['a cell that is gone', SHEET, /<c r="A3".*?<\/c>/, ''],
    ['a formula', SHEET, '<v>99.00</v>', '<f>1+1</f><v>99.00</v>'],
    ['another text', 'xl/sharedStrings.xml', 'Milk', 'Silk'],
    ['another format', 'xl/styles.xml', '0.0%', '0.0'],
  ])('finds %s', async (_, part, from, to) => {
    const found = await check(await changed(part, (xml) => xml.replace(from, to)));
    expect(found).toMatchObject([{ page: 0 }]);
    expect(found[0]?.cells).toBeGreaterThan(0);
  });

  test('finds a sheet that is gone', async () => {
    const both = [prices, prices];
    const { file, places } = written(both);
    const wanted = both.map((table, page) => ({ page, table }));
    expect(await differencesOf(file, wanted, places, () => seenOf(text))).toEqual([]);
    const one = written([prices]).file;
    expect(await differencesOf(one, wanted, places, () => seenOf(text))).toHaveLength(2);
  });

  test('finds a number that does not stand on the page like that, and letters that are not there', async () => {
    const { file } = written([prices]);
    // The page shows 50.1234 where the table was read as 1234.50.
    const turned = seenOf(text.replace('1,234.50', '50.1,234'));
    expect(await check(file, prices, turned)).toMatchObject([{ cells: 0, numbers: 1, added: 0 }]);
    const { strange } = await checkXlsx(file, [{ page: 0, table: prices }], [PLACE], () => turned);
    expect(strange).toEqual([{ of: 0, row: 1, column: 1 }]);
    const short = { ...seenOf(text), text: text.replace('Milk', 'ilk') };
    expect(await check(file, prices, short)).toMatchObject([{ cells: 0, numbers: 0, added: 1 }]);
  });

  test('takes ١ ٢ ٣ for 1 2 3', async () => {
    const own = arabic.table(
      [0.5, 0.5],
      1,
      ['البند', '١'],
      ['خبز', '١٬٢٣٤٫٥'],
      ['ماء', '٣٠/١٢/٢٠٢٦'],
    );
    const { file, places, numbers } = written([own]);
    expect(numbers).toBe(2);
    const seen = { text: 'البند١خبز١٬٢٣٤٫٥ماء٣٠/١٢/٢٠٢٦', numbers: '1#1_234_5#30_12_2026' };
    expect(await differencesOf(file, [{ page: 0, table: own }], places, () => seen)).toEqual([]);
  });

  test('holds the name of a month against the page, and its day and year', async () => {
    const own = table(
      [0.5, 0.5],
      1,
      ['Item', 'Date'],
      ['Milk', '15 Jan 2026'],
      ['Tea', '3. März 2026'],
    );
    const { file, places, numbers } = written([own]);
    expect(numbers).toBe(2);
    const seen = { text: 'ItemDateMilk15Jan2026Tea3.März2026', numbers: '15#2026#3#2026' };
    const wanted = [{ page: 0, table: own }];
    expect(await differencesOf(file, wanted, places, () => seen)).toEqual([]);
    // 15 February.
    const parts = unzipSync(new Uint8Array(await file.arrayBuffer()));
    const xml = strFromU8(parts[SHEET] ?? new Uint8Array()).replace('46037', '46068');
    const other = new Blob([zipSync({ ...parts, [SHEET]: strToU8(xml) })]);
    expect(await differencesOf(other, wanted, places, () => seen)).toMatchObject([{ cells: 1 }]);
  });

  test('finds the name of a month on a page whose words have no spaces between them', async () => {
    const own = table(
      [0.5, 0.5],
      1,
      ['Item', 'Date'],
      ['Tax', 'Dec 16, 2024'],
      ['Law', 'Sept. 5, 2024'],
    );
    const { file, places, numbers } = written([own]);
    expect(numbers).toBe(2);
    const check = async (text: string) =>
      differencesOf(file, [{ page: 0, table: own }], places, () => ({
        text,
        numbers: '16_2024#5_2024',
      }));
    expect(await check('ItemDateTaxDec16,2024LawSept.5,2024')).toEqual([]);
    // Another month.
    expect(await check('ItemDateTaxOct16,2024LawSept.5,2024')).toMatchObject([{ cells: 0 }]);
  });

  test('takes the date that no other cell has, where a page has it twice', async () => {
    const own = table([0.5, 0.5], 1, ['Law', 'Date'], ['LAW 58 NOV. 15, 2021', 'Nov. 15, 2021']);
    const { file, places, numbers } = written([own]);
    expect(numbers).toBe(1);
    const seen = { text: 'LawDateLAW58NOV.15,2021Nov.15,2021', numbers: '58#15_2021#15_2021' };
    // As a whole page, where every letter counts.
    const wanted = [{ page: 0, table: undefined }];
    expect(await differencesOf(file, wanted, places, () => seen)).toEqual([]);
  });

  test('sees numbers as they stand on the page, in whatever order the file has their letters', () => {
    const letter = (sign: string, left: number, baseline = 100): Letter => ({
      ...{ text: sign, left, right: left + 5, top: baseline - 8, bottom: baseline + 2 },
      ...{ baseline, size: 10, turn: 0, isFirst: false },
    });
    const letters = [
      letter('٥', 20),
      letter('٫', 15),
      letter('٢', 10),
      letter('7', 90),
      letter('8', 10, 120),
    ];
    expect(seenOn(letters)).toEqual({ text: '٥٫٢78', numbers: '2_5#7#8' });
  });
});

test('numbers are shown as a program shows them', () => {
  for (const [value, format, wanted] of [
    ['1234.50', '#,##0.00', '1,234.50'],
    ['1234567', '#,##0', '1,234,567'],
    ['-0.030', '0.0%', '-3.0%'],
    ['1.50', '0%', '150%'],
    ['-300.25', '"$"#,##0.00;("$"#,##0.00)', '($300.25)'],
    ['3.1', '+0.0;-0.0', '+3.1'],
    ['0.25', '#.00', '.25'],
    ['12.50', '#,##0.00" €"', '12.50 €'],
    ['46386', 'dd"/"mm"/"yyyy', '30/12/2026'],
    ['46027', 'yyyy"-"m"-"d', '2026-1-5'],
    ['46096', '[$-407]d". "mmmm" "yyyy', '15. März 2026'],
  ] as const)
    expect(shownNumber(value, format)).toBe(wanted);
});

describe('a page as rows', () => {
  type Line = PageText['lines'][number];
  const line = (
    isRtl: boolean,
    ...parts: (readonly [text: string, left: number, right: number])[]
  ) =>
    ({
      isRtl,
      cells: parts.map(([text, left, right]) => [{ text, box: [left, 0, right, 10] }]),
    }) as Line;
  const rowsOf = (...lines: Line[]) => {
    const { cells, direction } = sheetOfLines(0, { lines }, []);
    const rows: string[][] = lines.map(() => []);
    for (const { row, column, text } of cells) (rows[row] ??= [])[column] = text;
    return {
      rows: rows.map((own) => Array.from(own, (text: string | undefined) => text ?? '')),
      direction,
    };
  };

  test('each line is a row, and parts under each other are in one column', () => {
    const { rows, direction } = rowsOf(
      line(false, ['A title', 0, 80]),
      line(false, ['Day', 0, 20], ['Room', 100, 130], ['Who', 200, 220]),
      line(false, ['Monday', 0, 40], ['Garden', 100, 140], ['Parents', 200, 240]),
      line(false, ['Friday', 0, 40], ['Everyone', 200, 250]),
      line(false, ['of the school', 200, 260]),
      line(false, ['Sunday', 0, 40], ['Hall', 100, 120], ['Nobody', 200, 240]),
      line(false, ['The end.', 0, 80]),
    );
    expect(direction).toBe('ltr');
    expect(rows).toEqual([
      ['A title'],
      ['Day', 'Room', 'Who'],
      ['Monday', 'Garden', 'Parents'],
      ['Friday', '', 'Everyone'],
      ['', '', 'of the school'],
      ['Sunday', 'Hall', 'Nobody'],
      ['The end.'],
    ]);
  });

  test('in Arabic the first column is the right one', () => {
    const { rows, direction } = rowsOf(
      line(true, ['اليوم', 180, 200], ['المكان', 100, 130], ['من', 0, 20]),
      line(true, ['الأحد', 180, 200], ['الجميع', 0, 30]),
      line(true, ['الاثنين', 180, 200], ['القاعة', 100, 130], ['المدارس', 0, 40]),
    );
    expect(direction).toBe('rtl');
    expect(rows[1]).toEqual(['الأحد', '', 'الجميع']);
  });

  test('parts that stand under no others follow each other', () => {
    const { rows } = rowsOf(
      line(false, ['a', 0, 50], ['b', 60, 100]),
      line(false, ['c', 30, 70], ['d', 80, 120]),
    );
    expect(rows).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });
});
