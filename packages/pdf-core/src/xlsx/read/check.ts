import { textOfBlock, type Letter, type Table } from '@pdf-tools/reading';
import { Tally } from '../../docx/read/check.ts';
import { plain } from '../../docx/read/plain.ts';
import { faultsIn, type PagePieces, type ReadTable } from '../../docx/read/tables.ts';
import { readXlsx, shownNumber, type ReadCell, type ReadSheet } from './workbook.ts';

/** How the sheets of a page differ from the PDF. Numbers alone, so that nothing quotes the document. */
export interface PageDifference {
  /** Counted from 0. */
  readonly page: number;
  /** Cells that are not in their place, or say something else than the table that was found. */
  readonly cells: number;
  /** Numbers that do not stand on the page as they stand in the sheet. */
  readonly numbers: number;
  /** Letters and digits of the page that no sheet has. Counted only where all of the page was wanted. */
  readonly missing: number;
  /** Letters and digits that the page does not have, or not as often. */
  readonly added: number;
  /** Rows and texts of a table on the page that its sheet does not have, or that it has as one. */
  readonly tables: number;
}

/** What stands on a page, for the check: every letter, and the numbers as they are seen. */
export interface PageSeen {
  readonly text: string;
  readonly numbers: string;
  /** Where everything stands. Without it, no table is counted. */
  readonly pieces?: PagePieces;
}

export interface StrangeNumber {
  /** Its number among the sheets that were wanted, and its place there. */
  readonly of: number;
  readonly row: number;
  readonly column: number;
}
export interface Checked {
  /** The pages that differ. */
  readonly differs: readonly PageDifference[];
  /** Numbers that do not stand on their page like that. */
  readonly strange: readonly StrangeNumber[];
}

/** One of the sheets that were wanted. */
export interface WantedSheet {
  readonly page: number;
  /** Undefined for a sheet with all lines of its page. */
  readonly table?: Table;
}

interface Place {
  readonly of: number;
  readonly from: readonly [row: number, column: number];
  readonly sheet: number;
  readonly at: number;
  readonly title: string | undefined;
}

/**
 * Opens a finished Excel file and holds every cell against the tables that were found, and the numbers and
 * letters against the pages themselves. Gives the pages that differ.
 */
export async function checkXlsx(
  file: Blob,
  wanted: readonly WantedSheet[],
  places: readonly Place[],
  seen: (page: number) => PageSeen,
): Promise<Checked> {
  const read = await readXlsx(file);
  const pages = new Map<number, { cells: number; sheets: ReadSheet[]; isWhole: boolean }>();
  for (const { page, table } of wanted)
    pages.set(page, pages.get(page) ?? { cells: 0, sheets: [], isWhole: table === undefined });
  // More sheets than were wanted, or fewer: then no cell is where it should be.
  if (read.length !== Math.max(0, ...places.map(({ sheet }) => sheet + 1)))
    return {
      differs: [...pages.keys()].map((page) => ({
        ...{ page, cells: 1, numbers: 0 },
        ...{ missing: 0, added: 0, tables: 0 },
      })),
      strange: [],
    };
  const sheets = partsOf(read, places);
  const grids = wanted.map(({ table }) => (table === undefined ? undefined : gridOf(table)));
  const found = new Map<number, number>();
  const strange: StrangeNumber[] = [];
  for (const [at, sheet] of sheets.entries()) {
    const { of, from } = places[at] as Place;
    const own = pages.get(wanted[of]?.page ?? -1);
    if (own === undefined) continue;
    own.sheets.push(sheet);
    own.cells += sheet.strays;
    const { numbers } = seen(wanted[of]?.page ?? -1);
    for (const [place, cell] of sheet.cells) {
      const isStrange =
        cell.kind === 'formula' || (cell.kind === 'number' && !isOnPage(cell, numbers));
      const [row, column] = placeIn(place);
      if (isStrange) strange.push({ of, row: row + from[0], column: column + from[1] });
    }
    const grid = grids[of];
    if (grid === undefined) continue;
    const { right, wrong } = compare(sheet, grid, from);
    own.cells += wrong;
    found.set(of, (found.get(of) ?? 0) + right + wrong);
  }
  // A cell that no sheet has.
  for (const [of, grid] of grids.entries()) {
    const own = pages.get(wanted[of]?.page ?? -1);
    if (grid !== undefined && own !== undefined)
      own.cells += Math.max(0, grid.size - (found.get(of) ?? 0));
  }
  const differs = [...pages].flatMap(([page, { cells, sheets, isWhole }]) => {
    const { text, pieces } = seen(page);
    const own = sheets.map((sheet) => withMonthsOf(text, sheet));
    const tally = new Tally().add(text, -1);
    const all = own.flatMap((sheet) => [...sheet.cells.values()]);
    for (const cell of all) tally.add(shown(cell));
    const { missing, added } = withEitherDigits(tally, all, text);
    const numbers = strange.filter(({ of }) => wanted[of]?.page === page).length;
    const faults = isWhole || pieces === undefined ? undefined : faultsIn(own.map(tableIn), pieces);
    const tables =
      faults === undefined ? 0 : faults.lostRows + faults.lostCells + faults.joinedRows;
    const difference = { page, cells, numbers, missing: isWhole ? missing : 0, added, tables };
    return cells + numbers + difference.missing + added + tables === 0 ? [] : [difference];
  });
  return { differs, strange };
}

/**
 * The part of a sheet that holds each table, with places counted from its first row. The name above it
 * belongs to no table. If it says something else, or a cell stands where none should, that counts.
 */
function partsOf(read: readonly ReadSheet[], places: readonly Place[]) {
  const cells = places.map(() => new Map<string, ReadCell>());
  const strays = places.map(({ title }): number => (title === undefined ? 0 : 1));
  for (const [nth, sheet] of read.entries()) {
    const own = [...places.entries()]
      .filter(([, place]) => place.sheet === nth)
      .sort(([, a], [, b]) => a.at - b.at);
    for (const [name, cell] of sheet.cells) {
      const [row, column] = placeIn(name);
      const above = own.findLast(([, { at, title }]) => row >= (title === undefined ? at : at - 1));
      if (above === undefined) continue;
      const [index, { at, title }] = above;
      if (row >= at) cells[index]?.set(name.replace(/\d+$/, String(row - at + 1)), cell);
      else if (column === 0 && cell.kind === 'text' && cell.text === title) strays[index] = 0;
      else strays[index] = (strays[index] ?? 0) + 1;
    }
  }
  return places.map((place, at) => ({
    ...(read[place.sheet] as ReadSheet),
    cells: cells[at] ?? new Map<string, ReadCell>(),
    merged: (read[place.sheet]?.merged ?? []).flatMap((range) => {
      const rows = range.split(':').map((name) => placeIn(name)[0] - place.at + 1);
      const names = range.split(':').map((name) => name.replace(/\d+$/, ''));
      return rows.some((row) => row < 1)
        ? []
        : [rows.map((row, nth) => `${names[nth] ?? ''}${String(row)}`).join(':')];
    }),
    strays: strays[at] ?? 0,
  }));
}

/** "C2" is row 1 and column 2, counted from 0. */
function placeIn(place: string): [row: number, column: number] {
  const [, letters = '', number = ''] = /^([A-Z]+)(\d+)$/.exec(place) ?? [];
  const column = Array.from(letters).reduce((sum, one) => sum * 26 + one.charCodeAt(0) - 64, 0);
  return [Number(number) - 1, column - 1];
}

const shown = (cell: ReadCell): string =>
  cell.kind === 'text'
    ? cell.text
    : cell.kind === 'number'
      ? shownNumber(cell.value, cell.format)
      : '';

/**
 * The dates with the name of a month as this page has them: a program shows "January" or "Jan" in its own
 * way. A name that is not on the page, between the same day and year, stays as it is shown, and so counts.
 */
function withMonthsOf(page: string, sheet: ReadSheet): ReadSheet {
  const texts = [...sheet.cells.values()]
    .map((cell) => (cell.kind === 'text' ? bare(cell.text) : ''))
    .join('\n');
  const cells = [...sheet.cells].map(([place, cell]): [string, ReadCell] => {
    if (cell.kind !== 'number' || !cell.format.includes('mmm')) return [place, cell];
    const own = shown(cell);
    const name = /\p{L}+/u.exec(own)?.[0] ?? '';
    const [first = '', second = ''] = own.match(/\d+/g) ?? [];
    const apart = '[^\\p{L}\\p{Nd}]*';
    const there = [
      `${first}${apart}(\\p{L}+)${apart}${second}`,
      `(\\p{L}+)${apart}${first}${apart}${second}`,
    ]
      .flatMap((how) => [...page.matchAll(new RegExp(how, 'gu'))])
      .flatMap(([all, letters = '']) => {
        const month = endingsOf(letters).find((one) => isSameMonth(own, one));
        return month === undefined ? [] : [{ month, date: bare(all.slice(all.indexOf(month))) }];
      });
    // A page can have the date twice, in capitals in its heading: that one is in a cell with text.
    const found = there.find(({ date }) => !texts.includes(date)) ?? there[0];
    return [place, { kind: 'text', text: own.replace(name, found?.month ?? name) }];
  });
  return { ...sheet, cells: new Map(cells) };
}

/** The letters of a page have no spaces between them, so a month can hang on the word before it. */
const SHORTEST_MONTH = 3;
const endingsOf = (letters: string): string[] =>
  Array.from({ length: Math.max(0, letters.length - SHORTEST_MONTH + 1) }, (_, at) =>
    letters.slice(at),
  );

/** A sheet, or its part, as the check of tables takes it. */
function tableIn({ cells, merged }: ReadSheet): ReadTable {
  const spans = new Map(
    merged.map((range) => {
      const [from = '', to = ''] = range.split(':');
      return [from, placeIn(to)[0] - placeIn(from)[0] + 1] as const;
    }),
  );
  return {
    cells: [...cells].map(([place, cell]) => {
      const [row, column] = placeIn(place);
      return { row, column, rowSpan: spans.get(place) ?? 1, text: shown(cell) };
    }),
  };
}

/** A number that was written with ٠ to ٩ is shown with 0 to 9, so its digits count as those of the page. */
function withEitherDigits(tally: Tally, cells: readonly ReadCell[], text: string) {
  const western = (own: string) =>
    own.replace(/[٠-٩]/g, (digit) => String((digit.codePointAt(0) ?? 0) & 0xf));
  if (!/[٠-٩۰-۹]/.test(text)) return tally.sums();
  const both = new Tally().add(western(plain(text)), -1);
  for (const cell of cells) both.add(western(plain(shown(cell))));
  return both.sums();
}

type Grid = ReadonlyMap<string, string>;

/** The text of each cell by its row and column, from the table alone. */
function gridOf({ rows, columns }: Table): Grid {
  const taken = rows.map(() => new Set<number>());
  const grid = new Map<string, string>();
  for (const [row, cells] of rows.entries()) {
    let column = 0;
    for (const { rowSpan, columnSpan, blocks } of cells) {
      while (taken[row]?.has(column) === true && column < columns.length) column++;
      for (const own of taken.slice(row, row + rowSpan))
        for (let more = 0; more < columnSpan; more++) own.add(column + more);
      const text = blocks.map(textOfBlock).join('\n');
      if (text.trim() !== '') grid.set(`${String(row)} ${String(column)}`, text);
    }
  }
  return grid;
}

function compare(sheet: ReadSheet, grid: Grid, [top, left]: Place['from']) {
  let [right, wrong] = [0, 0];
  for (const [place, cell] of sheet.cells) {
    const [row, column] = placeIn(place);
    const text = grid.get(`${String(row + top)} ${String(column + left)}`);
    if (text !== undefined && says(cell, text)) right++;
    else wrong++;
  }
  return { right, wrong };
}

/** Whether a cell says what the table says there. */
function says(cell: ReadCell, text: string): boolean {
  if (cell.kind === 'formula') return false;
  if (cell.kind === 'text') return bare(cell.text) === bare(text);
  const own = shownNumber(cell.value, cell.format);
  const isLess = /[-\u2010-\u2013\u2212(]/.test(text.trim());
  return (
    figures(own) === figures(text) &&
    // The signs in a date are no minus.
    (/[ymd]/.test(cell.format) ||
      cell.value.startsWith('-') === (isLess && /[1-9]/.test(cell.value))) &&
    own.includes('%') === /[%٪]/.test(text) &&
    (!cell.format.includes('mmm') || isSameMonth(own, text))
  );
}

/** The name of a month as it is shown, and as the page has it: often a short form, or another name for it. */
function isSameMonth(shown: string, text: string): boolean {
  const [own = '', named = ''] = [shown, text].map(
    (one) => /\p{L}+/u.exec(one.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase())?.[0] ?? '',
  );
  const bones = (name: string) => name.replace(/[aeiou]/g, '');
  const others: Readonly<Record<string, string>> = { janner: 'januar', setiembre: 'septiembre' };
  return (
    named !== '' && (own.startsWith(named) || bones(own) === bones(named) || others[named] === own)
  );
}

/** Spaces and breaks aside, and the low quotation mark that stands for a comma. */
const bare = (text: string) => text.replaceAll('\u201A', ',').replace(/[\s\p{Cf}]+/gu, '');

/** Digits as 0 to 9, with one mark for whatever stands between two of them. */
const figures = (text: string): string =>
  digitsOf(text)
    .replace(/[^\d]+/g, '_')
    .replace(/^_|_$/g, '');
const digitsOf = (text: string) =>
  text.replace(/[٠-٩۰-۹]/g, (digit) => String((digit.codePointAt(0) ?? 0) & 0xf));

const isOnPage = (cell: Extract<ReadCell, { kind: 'number' }>, numbers: string): boolean => {
  const wanted = figures(shown(cell));
  // In an Arabic line, 30-12-2026 is seen as 2026-12-30.
  const isDate = /[ymd]/.test(cell.format);
  return (
    stands(wanted, numbers) ||
    (isDate && stands(wanted.split('_').reverse().join('_'), numbers)) ||
    // Letters stand between them: the name of the month.
    (cell.format.includes('mmm') && stands(wanted.replace('_', '#'), numbers))
  );
};

const stands = (wanted: string, numbers: string): boolean => {
  for (let at = numbers.indexOf(wanted); at >= 0; at = numbers.indexOf(wanted, at + 1))
    if (!/\d/.test(numbers[at - 1] ?? '') && !/\d/.test(numbers[at + wanted.length] ?? ''))
      return true;
  return false;
};

/** Shares of the size of the letters. */
const SAME_LINE = 0.35;
const APART = 0.12;
const FAR = 1;

/**
 * The page for this check, from the places of its letters alone. A number is read from the left in every
 * language, so its digits are put in the order in which they stand there, whatever the file says.
 */
export function seenOn(letters: readonly Letter[]): PageSeen {
  const lines: string[] = [];
  for (const [, own] of Map.groupBy(
    letters.filter(({ text }) => text.trim() !== ''),
    ({ turn }) => turn,
  )) {
    let line: Letter[] = [];
    const end = () => {
      if (line.some(({ text }) => /\p{Nd}/u.test(text))) lines.push(figuresIn(line));
      line = [];
    };
    for (const letter of own.toSorted((a, b) => a.baseline - b.baseline)) {
      const [first] = line;
      if (first !== undefined && letter.baseline - first.baseline > first.size * SAME_LINE) end();
      line.push(letter);
    }
    end();
  }
  return { text: letters.map(({ text }) => text).join(''), numbers: lines.join('#') };
}

function figuresIn(line: Letter[]): string {
  let [text, right] = ['', -Infinity];
  for (const letter of line.sort((a, b) => a.left + a.right - b.left - b.right)) {
    const gap = (letter.left - right) / letter.size;
    if (gap > APART) text += gap > FAR ? '#' : '_';
    text += /\p{Nd}/u.test(letter.text)
      ? digitsOf(letter.text)
      : /\p{L}/u.test(letter.text)
        ? '#'
        : '_';
    right = Math.max(right, letter.right);
  }
  return text
    .replace(/_+/g, '_')
    .replace(/_?#[_#]*/g, '#')
    .replace(/^[_#]+|[_#]+$/g, '');
}
