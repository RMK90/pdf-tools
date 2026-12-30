import {
  textOfBlock,
  type Cell,
  type Direction,
  type PageText,
  type Table,
  type TextLine,
} from '@pdf-tools/reading';

/** What becomes of one table or of one page: cells with their places, in the order in which they are read. */
export interface Sheet<Own extends SheetCell = SheetCell> {
  /** Counted from 0. */
  readonly page: number;
  /** In a sheet from the right, the first column stands at the right. */
  readonly direction: Direction;
  readonly headRows: number;
  readonly cells: readonly Own[];
}

export interface SheetCell {
  readonly row: number;
  readonly column: number;
  readonly rowSpan: number;
  readonly columnSpan: number;
  readonly text: string;
  /** All of its letters are of about one size. */
  readonly isEven: boolean;
  /** The check did not find it on the page as a number. */
  readonly staysText?: boolean;
}

/** A frame around a text is a table of one cell, and none that a sheet helps. */
export const isWorthASheet = ({ rows, columns }: Pick<Table, 'rows' | 'columns'>): boolean =>
  columns.length > 1 &&
  rows.length > 1 &&
  rows.flat().filter((cell) => textOfCell(cell) !== '').length > 2;

export const textOfCell = ({ blocks }: Cell): string =>
  blocks
    .map((block) => textOfBlock(block).trim())
    .filter((text) => text !== '')
    .join('\n');

/** A number of a note has about two thirds of the size of what it follows. */
const EVEN = 0.85;
const areEven = (sizes: readonly number[]) =>
  sizes.length === 0 || Math.min(...sizes) > Math.max(...sizes) * EVEN;

const sizesIn = ({ blocks }: Cell): number[] =>
  blocks.flatMap((block) => {
    if (block.kind === 'picture' || block.kind === 'rule') return [];
    const all = block.kind === 'list' ? block.items : [block];
    return all.flatMap(({ runs }) =>
      runs.filter(({ text }) => text.trim() !== '').map(({ size }) => size),
    );
  });

export function sheetOfTable(page: number, { direction, rows, columns, headRows }: Table): Sheet {
  /** How many rows more each column is covered from above. */
  const covered = columns.map(() => 0);
  const cells = rows.flatMap((own, row) => {
    const free = covered.map((left) => left === 0);
    for (const [at, left] of covered.entries()) covered[at] = Math.max(0, left - 1);
    return own.map((cell): SheetCell => {
      const column = Math.max(0, free.indexOf(true));
      const { rowSpan, columnSpan } = cell;
      free.fill(false, column, column + columnSpan);
      covered.fill(rowSpan - 1, column, column + columnSpan);
      const text = textOfCell(cell);
      return { row, column, rowSpan, columnSpan, text, isEven: areEven(sizesIn(cell)) };
    });
  });
  return { page, direction, headRows, cells };
}

type Span = readonly [from: number, to: number];

/** A part of a line, and from where to where it stands in the direction in which it is read. */
interface Part {
  readonly text: string;
  readonly span: Span;
  readonly box: readonly [left: number, top: number, right: number, bottom: number];
}

/** Letters with their size, to find the numbers of notes. */
interface SizedLetter {
  readonly text: string;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly size: number;
}

/**
 * Every line of a page as a row. Its parts are cells: under each other where lines that follow one
 * another have parts under each other, and otherwise one after the other.
 */
export function sheetOfLines(
  page: number,
  { lines }: PageText,
  letters: readonly SizedLetter[],
): Sheet {
  const cells: SheetCell[] = [];
  let row = 0;
  for (const group of groupsOf(lines)) {
    const parts = group.map(partsOf);
    const places = placesOf(parts);
    for (const [at, own] of parts.entries()) {
      for (const [nth, { text, box }] of own.entries()) {
        const column = places[at]?.[nth] ?? nth;
        const isEven = !/\p{Nd}/u.test(text) || areEven(sizesAt(box, letters));
        cells.push({ row, column, rowSpan: 1, columnSpan: 1, text, isEven });
      }
      row++;
    }
  }
  const fromRight = lines.filter(({ isRtl }) => isRtl).length;
  return { page, direction: fromRight * 2 > lines.length ? 'rtl' : 'ltr', headRows: 0, cells };
}

const partsOf = ({ cells, isRtl }: TextLine): Part[] =>
  cells.map((words) => {
    const boxes = words.map(({ box }) => box);
    const [left, right] = [
      Math.min(...boxes.map(([from]) => from)),
      Math.max(...boxes.map(([, , to]) => to)),
    ];
    const box = [
      left,
      Math.min(...boxes.map(([, top]) => top)),
      right,
      Math.max(...boxes.map(([, , , bottom]) => bottom)),
    ] as const;
    return {
      text: words.map(({ text }) => text).join(' '),
      span: isRtl ? [-right, -left] : [left, right],
      box,
    };
  });

const sizesAt = ([left, top, right, bottom]: Part['box'], letters: readonly SizedLetter[]) =>
  letters
    .filter((letter) => {
      const [x, y] = [(letter.left + letter.right) / 2, (letter.top + letter.bottom) / 2];
      return x >= left && x <= right && y >= top && y <= bottom && letter.text.trim() !== '';
    })
    .map(({ size }) => size);

/** Lines with several parts that follow each other. One with a single part may stand between two. */
function groupsOf(lines: readonly TextLine[]): TextLine[][] {
  const groups: TextLine[][] = [];
  const hasParts = (line: TextLine | undefined) => (line?.cells.length ?? 0) > 1;
  for (const [at, line] of lines.entries()) {
    const last = groups.at(-1);
    const before = last?.at(-1);
    const goesOn =
      before?.isRtl === line.isRtl &&
      (hasParts(line)
        ? hasParts(before) || hasParts(last?.at(-2))
        : hasParts(before) && hasParts(lines[at + 1]));
    if (goesOn && last !== undefined) last.push(line);
    else groups.push([line]);
  }
  return groups;
}

/** The column of every part. Undefined if they do not stand under each other. */
function placesOf(rows: readonly (readonly Part[])[]): (readonly number[])[] | [] {
  const most = Math.max(...rows.map(({ length }) => length));
  const full = rows.filter(({ length }) => length >= Math.max(2, most * 0.7));
  if (full.length < 2) return [];
  const columns: [number, number][] = [];
  for (const [from, to] of full
    .flat()
    .map(({ span }) => span)
    .sort((a, b) => a[0] - b[0])) {
    const last = columns.at(-1);
    if (last !== undefined && from < last[1] + 1) last[1] = Math.max(last[1], to);
    else columns.push([from, to]);
  }
  const placed = rows.map((parts) => {
    const own = parts.map(({ span }) => nearest(span, columns));
    return own.every((column, at) => at === 0 || column > (own[at - 1] ?? 0)) ? own : undefined;
  });
  return columns.length < most || placed.includes(undefined)
    ? []
    : placed.filter((own) => own !== undefined);
}

/** The column that a part covers most of, or that it is nearest to. A part over several stands in the first. */
function nearest([from, to]: Span, columns: readonly Span[]): number {
  const over = columns.map(([start, end]) => Math.min(to, end) - Math.max(from, start));
  const touched = over.findIndex((shared) => shared > 0);
  return touched >= 0 ? touched : over.indexOf(Math.max(...over));
}

export interface Limits {
  readonly rows: number;
  readonly columns: number;
  /** Signs in a cell. */
  readonly signs: number;
}
/** Those of the format. */
export const LIMITS: Limits = { rows: 1_048_576, columns: 16_384, signs: 32_767 };

/** A part of a sheet, and where it begins. */
export interface SheetPart<Own extends SheetCell> extends Sheet<Own> {
  readonly from: readonly [row: number, column: number];
}

/** What is too long or too wide for one sheet goes on in the next. */
export function partsWithin<Own extends SheetCell>(
  sheet: Sheet<Own>,
  { rows, columns }: Limits,
): SheetPart<Own>[] {
  const count = (end: (cell: SheetCell) => number, most: number) =>
    Math.max(1, Math.ceil(Math.max(0, ...sheet.cells.map(end)) / most));
  const down = count(({ row, rowSpan }) => row + rowSpan, rows);
  const across = count(({ column, columnSpan }) => column + columnSpan, columns);
  if (down === 1 && across === 1) return [{ ...sheet, from: [0, 0] }];
  return Array.from({ length: down * across }, (_, at): SheetPart<Own> => {
    const [top, left] = [Math.floor(at / across) * rows, (at % across) * columns];
    return {
      ...sheet,
      from: [top, left],
      headRows: top === 0 ? sheet.headRows : 0,
      cells: sheet.cells
        .filter(
          ({ row, column }) =>
            row >= top && row < top + rows && column >= left && column < left + columns,
        )
        .map((cell) => ({
          ...cell,
          row: cell.row - top,
          column: cell.column - left,
          rowSpan: Math.min(cell.rowSpan, top + rows - cell.row),
          columnSpan: Math.min(cell.columnSpan, left + columns - cell.column),
        })),
    };
  });
}
