import { strToU8 } from 'fflate';
import { blobOf } from '../../blob.ts';
import { escaped, HEAD } from '../../docx/write/xml.ts';
import { zipPieces } from '../../docx/write/zip.ts';
import { namesOf, namesOfAll } from './names.ts';
import {
  LIMITS,
  partsWithin,
  type Limits,
  type Sheet,
  type SheetCell,
  type SheetPart,
} from './sheet.ts';
import { MAIN, Styles } from './styles.ts';
import { valuesOfFile, type CellValue } from './values.ts';

const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const PART = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
export const XLSX = `${PART}.sheet`;

/** Where a sheet of the finished file comes from, for whoever checks it. */
export interface SheetPlace {
  /** The number of the table among those that were given. */
  readonly of: number;
  /** Its first cell there. Not 0 only for a table that is too long for one sheet. */
  readonly from: readonly [row: number, column: number];
  /** Which sheet of the file, and in which row of it the table begins, counted from 0. */
  readonly sheet: number;
  readonly at: number;
  /** What stands in the row above it, where a sheet holds several tables. */
  readonly title: string | undefined;
}

interface Written {
  readonly file: Blob;
  readonly places: readonly SheetPlace[];
  /** How many cells are numbers or dates. */
  readonly numbers: number;
  /** Pages on which the rest of the file decided what the signs of a number are. */
  readonly byFile: readonly number[];
}

/**
 * An Excel file with a sheet for each of these. What it does and does not keep: docs/tools/pdf-to-excel.md.
 * "words" name a sheet by its page, as "Page {page}". With "all", the name of one sheet for all of them,
 * they stand below each other there, each under the name of its page.
 */
export function writeXlsx(
  sheets: readonly Sheet[],
  words: string,
  limits: Limits = LIMITS,
  all?: string,
): Written {
  // Decided for whole tables, also where one goes over two sheets.
  const cells = sheets.map((sheet) =>
    sheet.cells.map((cell) => ({ ...cell, isHead: cell.row < sheet.headRows })),
  );
  const values = valuesOfFile(cells);
  // Together, each table has a row above it.
  const room = all === undefined ? limits : { ...limits, rows: limits.rows - 1 };
  const tables = sheets.flatMap((sheet, of) => {
    const valued = (cells[of] ?? []).map((cell, at): ValuedCell => ({
      ...cell,
      value: cell.staysText === true ? undefined : values[of]?.[at],
    }));
    return partsWithin({ ...sheet, cells: valued }, room).map((part) => ({ ...part, of }));
  });
  const titles = namesOf(
    tables.map(({ page }) => page),
    words,
  );
  const { parts, places } =
    all === undefined
      ? {
          parts: tables,
          places: tables.map(({ of, from }, sheet): SheetPlace => ({
            ...{ of, from, sheet },
            ...{ at: 0, title: undefined },
          })),
        }
      : together(tables, titles, limits);
  const names = all === undefined ? titles : namesOfAll(parts.length, all);
  const styles = new Styles();
  const texts = new Texts(limits.signs);
  const written = parts.map((part, at) => sheetXml(part, at === 0, styles, texts));
  const count = parts.map((_, at) => String(at + 1));
  const files = {
    '[Content_Types].xml': contentTypes(count),
    '_rels/.rels': relations([['rId1', 'officeDocument', 'xl/workbook.xml']]),
    'xl/workbook.xml': `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${OFFICE}"><bookViews><workbookView/></bookViews><sheets>${names
      .map(
        (name, at) =>
          `<sheet name="${escaped(name)}" sheetId="${String(at + 1)}" r:id="rId${String(at + 1)}"/>`,
      )
      .join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': relations([
      ...count.map((at) => [`rId${at}`, 'worksheet', `worksheets/sheet${at}.xml`] as const),
      ['styles', 'styles', 'styles.xml'],
      ['texts', 'sharedStrings', 'sharedStrings.xml'],
    ]),
    ...Object.fromEntries(
      written.map((xml, at) => [`xl/worksheets/sheet${String(at + 1)}.xml`, xml]),
    ),
    'xl/styles.xml': styles.xml(),
    'xl/sharedStrings.xml': texts.xml(),
  };
  const pieces = zipPieces(
    Object.entries(files).map(([name, text]) => ({ name, text: strToU8(text) })),
  );
  return {
    file: blobOf(joined(pieces), XLSX),
    places,
    numbers: tables.reduce(
      (sum, own) => sum + own.cells.filter(({ value }) => value !== undefined).length,
      0,
    ),
    byFile: [
      ...new Set(
        tables
          .filter((own) => own.cells.some(({ value }) => value?.isByFile === true))
          .map(({ page }) => page),
      ),
    ],
  };
}

const rowsOf = ({ cells }: Pick<Sheet, 'cells'>) =>
  cells.reduce((most, { row, rowSpan }) => Math.max(most, row + rowSpan), 1);

/**
 * All tables below each other, with an empty row between them and the name of the page above each. The
 * sheet runs as most of them do, and the first column of each is the first one of the sheet.
 */
function together(
  tables: readonly (SheetPart<ValuedCell> & { readonly of: number })[],
  titles: readonly string[],
  limits: Limits,
) {
  const parts: { cells: ValuedCell[]; rows: number }[] = [];
  const places: SheetPlace[] = [];
  for (const [nth, table] of tables.entries()) {
    const height = rowsOf(table);
    const title = titles[nth] ?? '';
    let last = parts.at(-1);
    if (last === undefined || last.rows + height + 2 > limits.rows)
      parts.push((last = { cells: [], rows: 0 }));
    const top = last.rows === 0 ? 0 : last.rows + 1;
    const one = { rowSpan: 1, columnSpan: 1, isEven: true, isHead: true, value: undefined };
    last.cells.push({ row: top, column: 0, text: title, ...one });
    for (const cell of table.cells) last.cells.push({ ...cell, row: cell.row + top + 1 });
    last.rows = top + 1 + height;
    places.push({
      ...{ of: table.of, from: table.from },
      ...{ sheet: parts.length - 1, at: top + 1, title },
    });
  }
  const fromRight = tables.filter(({ direction }) => direction === 'rtl').length;
  const direction = fromRight * 2 > tables.length ? ('rtl' as const) : ('ltr' as const);
  return { parts: parts.map(({ cells }) => ({ page: 0, direction, headRows: 0, cells })), places };
}

/**
 * A ZIP has five pieces for each sheet. WebKit takes over every blob on the thread of the page, and those
 * of 2,000 sheets held it for 300 ms. A sheet is packed text, so all of them together are small.
 */
function joined(pieces: ReturnType<typeof zipPieces>): Uint8Array {
  const parts = pieces.filter((piece) => piece instanceof Uint8Array);
  const whole = new Uint8Array(parts.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const part of parts) {
    whole.set(part, at);
    at += part.length;
  }
  return whole;
}

interface ValuedCell extends SheetCell {
  /** In a row of the head, or the name of a page above a table. */
  readonly isHead: boolean;
  readonly value: CellValue | undefined;
}

const relations = (all: readonly (readonly [string, string, string])[]) =>
  `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">${all
    .map(
      ([id, type, target]) =>
        `<Relationship Id="${id}" Type="${OFFICE}/${type}" Target="${target}"/>`,
    )
    .join('')}</Relationships>`;

const contentTypes = (sheets: readonly string[]) =>
  `${HEAD}<Types xmlns="${PACKAGE}/content-types">${[
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    ...[
      ['workbook', 'sheet.main'],
      ['styles', 'styles'],
      ['sharedStrings', 'sharedStrings'],
      ...sheets.map((at) => [`worksheets/sheet${at}`, 'worksheet'] as const),
    ].map(
      ([name = '', type = '']) =>
        `<Override PartName="/xl/${name}.xml" ContentType="${PART}.${type}+xml"/>`,
    ),
  ].join('')}</Types>`;

/** Each text once. A cell has its number, and so no text can become a formula. */
class Texts {
  readonly #numbers = new Map<string, number>();
  #uses = 0;
  readonly #signs: number;

  constructor(signs: number) {
    this.#signs = signs;
  }

  numberOf(text: string): number {
    this.#uses++;
    // Not between the two halves of a sign.
    const own = text.slice(0, this.#signs).replace(/[\uD800-\uDBFF]$/, '');
    const number = this.#numbers.get(own) ?? this.#numbers.size;
    this.#numbers.set(own, number);
    return number;
  }

  xml(): string {
    const all = [...this.#numbers.keys()].map(
      (text) => `<si><t xml:space="preserve">${escaped(literal(text))}</t></si>`,
    );
    return `${HEAD}<sst xmlns="${MAIN}" count="${String(this.#uses)}" uniqueCount="${String(all.length)}">${all.join('')}</sst>`;
  }
}

/** The format reads "_x0041_" as a sign by its number. A text that looks like it says so. */
const literal = (text: string) => text.replace(/_(?=x[0-9A-F]{4}_)/gi, '_x005F_');

/**
 * A text as a cell shows it. In a sheet from the right, a space between two digits would turn the parts of
 * a number round, and so would the low quotation mark that some fonts give for a comma.
 */
function tidy(text: string): string {
  const own = text
    .replaceAll('\u00AD', '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\t ]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/(?<=\p{Nd})\u201A(?=\p{Nd})/gu, ',')
    .trim();
  return /\p{L}/u.test(own) ? own : own.replace(/(?<=\p{Nd}) (?=\p{Nd})/gu, '\u00A0');
}

/** "A", "B" and so on, after "Z" comes "AA". */
export function columnName(column: number): string {
  let name = '';
  for (let left = column + 1; left > 0; left = Math.floor((left - 1) / 26))
    name = String.fromCharCode(65 + ((left - 1) % 26)) + name;
  return name;
}
const placeOf = (row: number, column: number) => `${columnName(column)}${String(row + 1)}`;

/** More rows than this would leave no room for those that move under them. */
const FROZEN = 8;

function sheetXml(
  sheet: Sheet<ValuedCell>,
  isFirst: boolean,
  styles: Styles,
  texts: Texts,
): string {
  const { direction, headRows } = sheet;
  const cells = sheet.cells.map((cell) => ({ ...cell, text: tidy(cell.text) }));
  const rows = rowsOf({ cells });
  const widths = widthsOf(cells);
  const byRow = Map.groupBy(cells, ({ row }) => row);
  const data = Array.from({ length: rows }, (_, row) => {
    const own = (byRow.get(row) ?? []).toSorted((a, b) => a.column - b.column);
    const xml = own.map(({ column, columnSpan, text, value, isHead }) => {
      if (text === '') return '';
      const place = placeOf(row, column);
      if (value !== undefined) {
        const style = styles.numberOf({
          format: value.format,
          isBold: isHead,
          wraps: false,
          isQuoted: false,
        });
        return `<c r="${place}" s="${String(style)}"><v>${value.value}</v></c>`;
      }
      const room = widths.slice(column, column + columnSpan).reduce((sum, width) => sum + width, 0);
      const style = styles.numberOf({
        isBold: isHead,
        wraps: text.includes('\n') || text.length > room,
        isQuoted: /^[=+\-@]/.test(text),
      });
      return `<c r="${place}" s="${String(style)}" t="s"><v>${String(texts.numberOf(text))}</v></c>`;
    });
    return xml.join('') === '' ? '' : `<row r="${String(row + 1)}">${xml.join('')}</row>`;
  });
  const merged = cells
    .filter(({ rowSpan, columnSpan }) => rowSpan * columnSpan > 1)
    .map(
      ({ row, column, rowSpan, columnSpan }) =>
        `<mergeCell ref="${placeOf(row, column)}:${placeOf(row + rowSpan - 1, column + columnSpan - 1)}"/>`,
    );
  const isFrozen = headRows > 0 && headRows < rows && headRows <= FROZEN;
  const below = placeOf(headRows, 0);
  const pane = `<pane ySplit="${String(headRows)}" topLeftCell="${below}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="${below}" sqref="${below}"/>`;
  const view = `<sheetView${direction === 'rtl' ? ' rightToLeft="1"' : ''}${isFirst ? ' tabSelected="1"' : ''} workbookViewId="0"`;
  return [
    `${HEAD}<worksheet xmlns="${MAIN}">`,
    `<sheetViews>${view}${isFrozen ? `>${pane}</sheetView>` : '/>'}</sheetViews>`,
    '<sheetFormatPr defaultRowHeight="15"/>',
    `<cols>${widths
      .map((width, at) => {
        const number = String(at + 1);
        return `<col min="${number}" max="${number}" width="${String(width)}" customWidth="1"/>`;
      })
      .join('')}</cols>`,
    `<sheetData>${data.join('')}</sheetData>`,
    merged.length === 0
      ? ''
      : `<mergeCells count="${String(merged.length)}">${merged.join('')}</mergeCells>`,
    '</worksheet>',
  ].join('');
}

/** In digits, as the format measures. Longer text is broken into lines, and a name of a column sooner. */
const WIDTH = { least: 6, most: 50, head: 18, room: 2 };

function widthsOf(cells: readonly ValuedCell[]): number[] {
  const columns = cells.reduce((most, own) => Math.max(most, own.column + own.columnSpan), 1);
  const widths = Array.from({ length: columns }, () => WIDTH.least);
  for (const { column, columnSpan, text, isHead } of cells) {
    if (columnSpan > 1) continue;
    const longest = (parts: readonly string[]) => Math.max(...parts.map(({ length }) => length));
    const lines = longest(text.split('\n'));
    // No word of a name is broken.
    const wanted = isHead
      ? Math.max(Math.min(lines, WIDTH.head), longest(text.split(/\s/)))
      : lines;
    const width = Math.min(WIDTH.most, wanted) + WIDTH.room;
    widths[column] = Math.max(widths[column] ?? 0, width);
  }
  return widths;
}
