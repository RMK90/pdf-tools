import type { Cluster } from '../clusters.ts';
import type { Box } from '../letter.ts';
import type { RecognisedPage } from '../recognised.ts';
import { isFigure, medianOf, textOf } from './figures.ts';
import {
  clustersIn,
  gridsOf,
  isAcross,
  outermost,
  tableIn,
  type GridCell,
  type GridTable,
} from './grids.ts';
import { isInk } from './lines.ts';
import { withoutLeaders } from './leaders.ts';
import { withFiguresOfColumns } from './misread-figures.ts';
import { refined } from './refine.ts';
import { tablesInColumns } from './scanned-columns.ts';
import { rowsOf } from './spaces.ts';
import { linedTables } from './table-lines.ts';
import { withoutLooseDashes, withWordsBesideLines } from './words-by-lines.ts';

/**
 * Tables on pages that were read from pictures, by the lines that are drawn there, and those without lines that
 * stand in one of two columns of text (docs/tools/scan-to-excel.md).
 * What it finds stands before what the words alone show. In doubt there is no table.
 */
export const scannedTables = {
  /** The page with its words as they stand in a table: without what lines, specks and dots were read as. */
  prepared: (page: RecognisedPage): RecognisedPage =>
    withFiguresOfColumns(withoutLeaders(withoutLooseDashes(withWordsBesideLines(page)))),
  tablesIn(rules: readonly Box[], clusters: readonly Cluster[]): GridTable[] {
    const lined = tablesByLines(rules, clusters);
    const taken = new Set(lined.flatMap(({ cells }) => cells.flatMap((cell) => cell.clusters)));
    return [...lined, ...tablesInColumns(clusters.filter((one) => !taken.has(one)))];
  },
};
export type ScannedTables = typeof scannedTables;

const tablesByLines = (rules: readonly Box[], clusters: readonly Cluster[]): GridTable[] =>
  outermost(
    linedTables(rules, clusters).flatMap(({ rules: own }) =>
      gridsOf(own).flatMap((grid) => {
        const table = tableIn(grid, clustersIn(grid.box, clusters), new Map(), ANY);
        if (table === undefined) return [];
        const whole = withWrappedNames(
          withoutEmptyColumns(
            withSignsJoined(withLinesInRows(withRowsByFigures(refined(table))), own),
          ),
        );
        const isTable =
          hasRowsOfFigures(whole) || (areWordsInBoxes(table) && !areLinesOfText(table, whole));
        return isTable ? [whole] : [];
      }),
    ),
  );

const inkIn = ({ clusters }: GridCell) => clusters.filter(isInk);
const isFilled = (cell: GridCell) => cell.clusters.some(isInk);
const textIn = (cell: GridCell) =>
  rowsOf(cell.clusters)
    .map((parts) => parts.map(textOf).join(' '))
    .join('\n')
    .trim();

/** The places of words that were read are not sharp, and one cell can hold a whole column until it is parted. */
const ANY = { cuts: Infinity, letters: Infinity };

/** Shares of the cells of a column, of the rows, and of all cells. */
const MOST = 0.6;
const FILLED = 0.25;
const SHOWN = 0.33;
const LEAST_ROWS = 3;
/** Of the cells with figures. */
const TWICE = 0.1;
/** In letters, without the spaces. */
const SENTENCE = 24;
/** Of the lines of a long cell: they stand at the heights of the rows beside it. */
const SHARED = 0.8;
/** How much of its height the text of a cell takes. The boxes of a form have their name above and room below. */
const HIGH = 0.4;

const filledIn = ({ cells }: GridTable) => cells.filter(isFilled);
const rowsIn = (table: GridTable) =>
  Array.from({ length: table.rows }, (_, row) =>
    filledIn(table).filter((cell) => cell.row === row),
  );
const numberings = (table: GridTable) =>
  table.widths.map((_, at) => numbersOn(columnOf(table, at)));

/** Three rows with figures are a table, and not the columns of a newspaper, the lines of a form or a chart. */
function hasRowsOfFigures(table: GridTable): boolean {
  const filled = filledIn(table);
  const area = filled.reduce((sum, { rowSpan, columnSpan }) => sum + rowSpan * columnSpan, 0);
  if (area < table.rows * table.widths.length * FILLED) return false;
  if (arePartsMissing(filled) || areColumnsOfText(table)) return false;
  const isNumbering = numberings(table);
  const rows = rowsIn(table);
  const withFigures = rows.filter(
    (row) =>
      row.filter((cell) => /[\p{L}\p{N}]/u.test(textIn(cell))).length > 1 &&
      row.some((cell) => isNumbering[cell.column] !== true && isFigure(textIn(cell))),
  );
  return withFigures.length >= Math.max(LEAST_ROWS, rows.length * SHOWN);
}

/** Words alone are a table if they fill a grid that is drawn around every cell. */
function areWordsInBoxes(table: GridTable): boolean {
  const plain = filledIn(table).filter(
    ({ rowSpan, columnSpan }) => rowSpan === 1 && columnSpan === 1,
  );
  if (table.rows < LEAST_ROWS || plain.length < table.rows * table.widths.length * MOST)
    return false;
  const heights = rowsIn(table).map((row) =>
    Math.max(
      ...row.map((cell) => {
        const ink = inkIn(cell);
        const height =
          Math.max(...ink.map(({ bottom }) => bottom)) - Math.min(...ink.map(({ top }) => top));
        return height / (cell.box[3] - cell.box[1]);
      }),
    ),
  );
  return (
    (medianOf(heights) ?? 0) >= HIGH &&
    !numberings(table).includes(true) &&
    !table.widths.some((_, at) => areNumberedNames(columnOf(table, at))) &&
    !hasSameRows(table)
  );
}

/**
 * Boxes that turn out to have more rows than are drawn can be the columns of a gazette, with short lines between
 * its items. Neither may the figures of two columns stand in one cell.
 */
const areLinesOfText = (drawn: GridTable, whole: GridTable) =>
  arePartsMissing(filledIn(whole)) || (whole.rows > drawn.rows * MORE && areColumnsOfText(whole));
const MORE = 1.5;

/** A form asks for the country and the code of every address again. */
function hasSameRows(table: GridTable): boolean {
  const rows = rowsIn(table).map((row) => row.map(textIn).join('\n'));
  return new Set(rows).size < rows.length;
}

/** Two figures in one cell are two columns that were read as one, or a page that could not be read. */
function arePartsMissing(filled: readonly GridCell[]): boolean {
  const figures = filled
    .map(textIn)
    .filter((text) => /\p{Nd}/u.test(text) && !/\p{L}{3}/u.test(text));
  return figures.filter((text) => TWO.test(text)).length > figures.length * TWICE;
}
const TWO = /\p{Nd}{4,}[^\p{Nd}]*\s+\p{Nd}{4,}|\p{Nd}[.,]\p{Nd}+\s+\p{Nd}+[.,]\p{Nd}/u;

/** Columns of text, as in a newspaper, have long lines side by side. */
function areColumnsOfText(table: GridTable): boolean {
  const long = table.widths.map((_, at) => {
    const own = columnOf(table, at).filter(isFilled);
    return (medianOf(own.map((cell) => inkIn(cell).length)) ?? 0) >= SENTENCE;
  });
  return long.filter(Boolean).length > 1;
}

/** The numbers of the lines of a form go on from each other, "12a, 12b, 13", and are no figures. */
function numbersOn(cells: readonly GridCell[]): boolean {
  const numbers = cells
    .toSorted((one, other) => one.row - other.row)
    .flatMap((cell) => /^[^\p{L}\p{N}]*(\d{1,2})[a-z]?$/u.exec(textIn(cell))?.[1] ?? [])
    .map(Number);
  const steps = numbers.slice(1).map((number, at) => number - (numbers[at] ?? 0));
  const next = steps.filter((step) => step === 0 || step === 1);
  return steps.length >= LEAST_ROWS && next.length >= steps.length * MOST && next.includes(1);
}

/** The boxes of a form are named "1a Your name, 2a Address". */
function areNumberedNames(cells: readonly GridCell[]): boolean {
  const numbers = cells
    .toSorted((one, other) => one.row - other.row)
    .flatMap((cell) => /^(\d{1,2})[a-z]?\s*\p{Lu}/u.exec(textIn(cell))?.[1] ?? [])
    .map(Number);
  return numbers.some((number, at) => at > 0 && number - (numbers[at - 1] ?? 0) === 1);
}

/** Cells by their column, of those that take one alone. */
const columnOf = (table: GridTable, at: number) =>
  table.cells.filter(({ column, columnSpan }) => column === at && columnSpan === 1);

const linesOf = (cell: GridCell) =>
  rowsOf(cell.clusters).map((parts) => {
    const ink = parts.flat().filter(isInk);
    return {
      text: parts.map(textOf).join(' '),
      baseline: ink[0]?.baseline ?? 0,
      size: ink[0]?.size ?? 0,
      top: Math.min(...ink.map(({ top }) => top)),
      bottom: Math.max(...ink.map(({ bottom }) => bottom)),
    };
  });

/** Names of several lines, each with its figure beside the last, are as many rows as there are figures. */
function withRowsByFigures(table: GridTable): GridTable {
  let own = table;
  for (let row = table.rows - 1; row >= 0; row--) {
    const cells = own.cells.filter((cell) => cell.row === row && cell.rowSpan === 1);
    const lines = cells.map(linesOf);
    const figures = lines
      .filter(
        (all) => all.length > 1 && all.every(({ text }) => isFigure(text.replace(/^[*•\s]+/u, ''))),
      )
      .toSorted((one, other) => other.length - one.length)[0];
    const names = lines
      .filter((all) => all.some(({ text }) => /\p{L}{3}/u.test(text)))
      .toSorted((one, other) => other.length - one.length)[0];
    if (figures === undefined || names === undefined) continue;
    const isBeside = figures.every((figure) =>
      names.some((name) => Math.abs(name.baseline - figure.baseline) < figure.size * 0.5),
    );
    const last = figures.at(-1);
    // Text after the last figure: here the figures stand beside the first line of each name.
    if (!isBeside || last === undefined || names.some(({ top }) => top > last.bottom)) continue;
    const cuts = figures.slice(0, -1).map((figure) => {
      const next = names.find(({ top }) => top > figure.baseline);
      return next === undefined ? figure.bottom : (figure.baseline + next.top) / 2;
    });
    own = withRowCut(own, row, cuts);
  }
  return own;
}
function withRowCut(table: GridTable, row: number, cuts: readonly number[]): GridTable {
  const cells = table.cells.flatMap((cell): GridCell[] => {
    if (cell.row > row) return [{ ...cell, row: cell.row + cuts.length }];
    if (cell.row + cell.rowSpan <= row) return [cell];
    if (cell.rowSpan > 1) return [{ ...cell, rowSpan: cell.rowSpan + cuts.length }];
    const edges = [cell.box[1], ...cuts, cell.box[3]];
    return edges.slice(1).map((bottom, at): GridCell => {
      const top = edges[at] ?? 0;
      const isIn = (one: Cluster) => {
        const middle = (one.top + one.bottom) / 2;
        return (at === 0 || middle >= top) && (at === cuts.length || middle < bottom);
      };
      return {
        ...cell,
        row: row + at,
        clusters: cell.clusters.filter(isIn),
        box: [cell.box[0], top, cell.box[2], bottom],
      };
    });
  });
  return { ...table, rows: table.rows + cuts.length, cells };
}

/**
 * A cell beside many rows whose lines stand at the heights of those rows is as many cells: the numbers of the
 * rows, where the lines across do not reach.
 */
function withLinesInRows(table: GridTable): GridTable {
  const tops = Array.from({ length: table.rows }, (_, row) =>
    table.cells.find((cell) => cell.row === row && cell.rowSpan === 1),
  );
  const cells = table.cells.flatMap((cell): GridCell[] => {
    const lines = rowsOf(cell.clusters).map((parts) => parts.flat());
    if (cell.rowSpan < LEAST_ROWS || lines.length < LEAST_ROWS) return [cell];
    const own = tops.slice(cell.row, cell.row + cell.rowSpan);
    if (own.includes(undefined)) return [cell];
    const beside = table.cells.filter(
      ({ row, rowSpan }) => rowSpan === 1 && row >= cell.row && row < cell.row + cell.rowSpan,
    );
    const heights = beside.flatMap(inkIn).map(({ baseline }) => baseline);
    const isShared = (line: readonly Cluster[]) =>
      heights.some((y) => Math.abs(y - (line[0]?.baseline ?? 0)) < (line[0]?.size ?? 0) * 0.5);
    if (lines.filter(isShared).length < lines.length * SHARED) return [cell];
    return own.flatMap((row, at): GridCell[] => {
      if (row === undefined) return [];
      const [, top, , bottom] = row.box;
      const isIn = (one: Cluster) => {
        const middle = (one.top + one.bottom) / 2;
        return (at === 0 || middle >= top) && (at === own.length - 1 || middle < bottom);
      };
      return [
        {
          ...cell,
          row: cell.row + at,
          rowSpan: 1,
          clusters: cell.clusters.filter(isIn),
          box: [cell.box[0], top, cell.box[2], bottom],
        },
      ];
    });
  });
  return { ...table, cells };
}

const SIGN = /^[+\-–—−±÷=]$/u;
/** The sign of a number can stand so far before it that it seems to have a column of its own. */
function withSignsJoined(table: GridTable, rules: readonly Box[]): GridTable {
  let own = table;
  for (let at = own.widths.length - 2; at >= 0; at--) {
    const signs = columnOf(own, at).filter(isFilled);
    // Beside a line, a dash says that there is nothing.
    const end = signs[0]?.box[2] ?? 0;
    if (rules.some((rule) => !isAcross(rule) && Math.abs(rule[0] - end) < 3)) continue;
    const alone = signs.filter((cell) => SIGN.test(textIn(cell)));
    const next = columnOf(own, at + 1);
    const before = alone.filter((cell) =>
      next.some((other) => other.row === cell.row && isFigure(textIn(other)) && isFilled(other)),
    );
    if (signs.length > 0 && before.length >= signs.length * MOST) own = withJoined(own, at);
  }
  return own;
}

/** A line that is a scratch, or that parts a head and not the rows below, leaves a column without a cell. */
function withoutEmptyColumns(table: GridTable): GridTable {
  let own = table;
  for (let at = own.widths.length - 1; at >= 0 && own.widths.length > 2; at--) {
    const filled = columnOf(own, at).filter(isFilled);
    if (filled.length > 0) continue;
    own = withJoined(own, at === 0 ? 0 : at - 1);
  }
  return own;
}

/** Column "at" and the one after it as one. */
function withJoined(table: GridTable, at: number): GridTable {
  const cells: GridCell[] = [];
  const isIn = ({ column, columnSpan }: GridCell) => column <= at && column + columnSpan > at + 1;
  for (const cell of table.cells) {
    if (isIn(cell)) cells.push({ ...cell, columnSpan: cell.columnSpan - 1 });
    else if (cell.column > at + 1) cells.push({ ...cell, column: cell.column - 1 });
    else if (cell.column !== at + 1) {
      const isLast = cell.column + cell.columnSpan === at + 1;
      const beside = table.cells.find(
        (other) =>
          other.column === at + 1 && other.row === cell.row && other.rowSpan === cell.rowSpan,
      );
      cells.push(isLast && beside !== undefined ? together(cell, beside) : cell);
    } else {
      const hasBeside = table.cells.some(
        (other) =>
          other.column + other.columnSpan === at + 1 &&
          other.row === cell.row &&
          other.rowSpan === cell.rowSpan,
      );
      if (!hasBeside) return table;
    }
  }
  const widths = table.widths.flatMap((width, nth) =>
    nth === at ? [width + (table.widths[at + 1] ?? 0)] : nth === at + 1 ? [] : [width],
  );
  return { ...table, widths, cells };
}
const together = (one: GridCell, other: GridCell): GridCell => ({
  ...one,
  columnSpan: one.columnSpan + other.columnSpan - 1,
  clusters: [...one.clusters, ...other.clusters],
  box: [
    Math.min(one.box[0], other.box[0]),
    Math.min(one.box[1], other.box[1]),
    Math.max(one.box[2], other.box[2]),
    Math.max(one.box[3], other.box[3]),
  ],
});

/**
 * A long name goes on in the next line, and its figures stand beside the last. Then the number of the row, before
 * the name, stands in the line above them.
 */
function withWrappedNames(table: GridTable): GridTable {
  const rowsNow = (cells: readonly GridCell[], count: number) =>
    Array.from({ length: count }, (_, row) => cells.filter((cell) => cell.row === row));
  const rows = rowsNow(table.cells, table.rows);
  const isPlain = (row: readonly GridCell[]) =>
    row.length === table.widths.length && row.every((cell) => cell.rowSpan === 1);
  const baselines = rows.map((row) => medianOf(row.flatMap(inkIn).map((one) => one.baseline)));
  const steps = baselines
    .slice(1)
    .flatMap((y, at) => (y === undefined ? [] : [y - (baselines[at] ?? y)]))
    .filter((step) => step > 0);
  const step = medianOf(steps) ?? 0;
  const goesOn = (row: number): boolean => {
    const [above = [], below = []] = [rows[row], rows[row + 1]];
    if (!isPlain(above) || !isPlain(below)) return false;
    const both = above.filter(
      (cell, at) => isFilled(cell) && below[at] !== undefined && isFilled(below[at]),
    );
    const [name] = both;
    if (name === undefined || both.length !== 1 || isFigure(textIn(name))) return false;
    const next = below.find(({ column }) => column === name.column);
    if (next === undefined || isFigure(textIn(next))) return false;
    const figures = (own: readonly GridCell[]) =>
      own.filter((cell) => cell !== name && cell !== next && isFilled(cell));
    if (figures(above).length === 0 || figures(below).length === 0) return false;
    const room = (baselines[row + 1] ?? 0) - (baselines[row] ?? 0);
    return room <= step * 1.3 && !/[.…:]{2}\s*$/u.test(textIn(name));
  };
  const joins = rows.map((_, row) => goesOn(row));
  if (!joins.includes(true)) return table;
  const place: number[] = [];
  for (const row of rows.keys())
    place.push(row === 0 ? 0 : (place[row - 1] ?? 0) + (joins[row - 1] === true ? 0 : 1));
  const cells = new Map<string, GridCell>();
  for (const cell of table.cells) {
    const row = place[cell.row] ?? 0;
    const end = place[cell.row + cell.rowSpan - 1] ?? row;
    const key = `${String(row)} ${String(cell.column)}`;
    const known = cells.get(key);
    const own = { ...cell, row, rowSpan: end - row + 1 };
    cells.set(
      key,
      known === undefined ? own : { ...together(known, own), columnSpan: own.columnSpan },
    );
  }
  return { ...table, rows: (place.at(-1) ?? 0) + 1, cells: [...cells.values()] };
}
