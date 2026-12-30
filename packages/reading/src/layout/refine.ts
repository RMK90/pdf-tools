import {
  guttersIn,
  hasFigures,
  isRow,
  medianOf,
  rowsOfText,
  textRow,
  type Range,
  type TextRow,
} from './figures.ts';
import type { GridCell, GridTable } from './grids.ts';
import { isInk } from './lines.ts';
import { rowsOf } from './spaces.ts';

/**
 * Many tables have lines only around groups of their rows, or between some of their columns. The words say
 * where the others are: rows of figures that stand below each other.
 */

/** Rows that show the same columns before anyone believes them. */
const LEAST = 3;
/** Shares of the rows that must show a column, and of the cells of a column that must be figures. */
const SHOWN = 0.6;

export function refined(table: GridTable): GridTable {
  return withRows(withoutSpans(withColumns(table)));
}

const linesIn = ({ clusters }: GridCell): TextRow[] => rowsOf(clusters).map(textRow);

/** Cells of the same columns are looked at together. */
function withColumns(table: GridTable): GridTable {
  const lefts = edgesOf(table.cells, 0, table.box[2], ({ column }) => column);
  if (pairs([...lefts, table.box[2]]).some(([from, to]) => to <= from)) return table;
  const groups = new Map<string, GridCell[]>();
  for (const cell of table.cells) {
    const key = `${String(cell.column)} ${String(cell.columnSpan)}`;
    groups.set(key, [...(groups.get(key) ?? []), cell]);
  }
  const cuts = new Map<GridCell, readonly number[]>();
  const all = new Set<number>(lefts);
  for (const cells of groups.values()) {
    const [first] = cells;
    if (first === undefined) continue;
    const inner = lefts.slice(first.column + 1, first.column + first.columnSpan);
    const lines = cells.flatMap(linesIn);
    const parted = lines.filter((line) => line.places.length > 1 && isRow(line));
    if (parted.length < LEAST || parted.length < lines.filter(hasFigures).length * SHOWN) continue;
    const gutters = guttersIn(parted);
    const columns = pairs([-Infinity, ...gutters.map(([from, to]) => (from + to) / 2), Infinity]);
    const ofFigures = columns.filter(([from, to]) => {
      const own = parted.flatMap(({ places }) =>
        places.filter(({ left, right }) => left >= from && right <= to),
      );
      return own.filter(({ isFigure }) => isFigure).length >= own.length * SHOWN;
    });
    // The names of the rows can stand at both sides.
    if (gutters.length === 0 || ofFigures.length < Math.max(1, columns.length - 2)) continue;
    // A line that is there already is the edge of the column.
    const places = gutters.map(([from, to]) => {
      const known = inner.find((x) => x > from - 2 && x < to + 2);
      return known ?? [...all].find((x) => x > from && x < to) ?? (from + to) / 2;
    });
    // Its columns can begin elsewhere than its own lines, where the grid has one that no cell needs.
    const [from, to] = [
      (lefts[first.column] ?? 0) + 1,
      (lefts[first.column + first.columnSpan] ?? table.box[2]) - 1,
    ];
    const xs = [...new Set(places)].filter((x) => x > from && x < to);
    for (const x of xs) all.add(x);
    for (const cell of cells) cuts.set(cell, xs);
  }
  if (cuts.size === 0) return table;
  const edges = [...all, table.box[2]].sort((a, b) => a - b);
  const at = (x: number) => edges.indexOf(x);
  const ends = [...lefts, table.box[2]];
  const cells = table.cells.flatMap((cell): GridCell[] => {
    const [from, to] = [lefts[cell.column] ?? 0, ends[cell.column + cell.columnSpan] ?? 0];
    const places = linesIn(cell).flatMap((line) => line.places);
    // A title over several columns stays one cell, also one that stands upright, line beside line.
    const isTitle = cell.turned !== undefined && places.length === 0;
    const own = (cuts.get(cell) ?? []).filter(
      (x) => !isTitle && !places.some(({ left, right }) => left < x - 1 && right > x + 1),
    );
    return pairs([from, ...own, to]).map(([left, right]) => ({
      ...cell,
      column: at(left),
      columnSpan: at(right) - at(left),
      clusters: cell.clusters.filter((one) => {
        const middle = (one.left + one.right) / 2;
        return (left === from || middle >= left) && (right === to || middle < right);
      }),
      box: [left, cell.box[1], right, cell.box[3]],
    }));
  });
  return { ...table, widths: pairs(edges).map(([from, to]) => to - from), cells };
}

/**
 * A cell beside several rows, with a line for most of them, is as many cells. The name of a group beside its
 * rows has fewer lines, or lines at other heights.
 */
function withoutSpans(table: GridTable): GridTable {
  const cells = table.cells.flatMap((cell): GridCell[] => {
    if (cell.rowSpan === 1) return [cell];
    const beside = table.cells.filter(
      (other) =>
        other !== cell &&
        other.row < cell.row + cell.rowSpan &&
        other.row + other.rowSpan > cell.row,
    );
    const rows = rowsOf(beside.flatMap(({ clusters }) => clusters))
      .map(textRow)
      .filter((row) => hasFigures(row) && row.baseline > cell.box[1] && row.baseline < cell.box[3]);
    const own = linesIn(cell);
    const shared = rows.filter(({ baseline, size }) =>
      own.some((line) => Math.abs(line.baseline - baseline) < size * 0.35),
    );
    if (shared.length < Math.max(2, rows.length * SHOWN)) return [cell];
    const tops = beside
      .filter(({ row }) => row > cell.row)
      .map(({ row, box }) => ({ row, top: box[1] }));
    const edges = [
      { row: cell.row, top: cell.box[1] },
      ...Array.from({ length: cell.rowSpan - 1 }, (_, at) =>
        tops.find(({ row }) => row === cell.row + at + 1),
      ),
      { row: cell.row + cell.rowSpan, top: cell.box[3] },
    ];
    if (!edges.every((edge) => edge !== undefined)) return [cell];
    return edges.slice(1).map(({ top: bottom }, at): GridCell => {
      const { row, top } = edges[at] ?? { row: cell.row, top: cell.box[1] };
      return {
        ...cell,
        row,
        rowSpan: 1,
        clusters: cell.clusters.filter((one) => {
          const middle = (one.top + one.bottom) / 2;
          return (at === 0 || middle >= top) && (at === edges.length - 2 || middle < bottom);
        }),
        box: [cell.box[0], top, cell.box[2], bottom],
      };
    });
  });
  return { ...table, cells };
}

/** A row of the grid that holds several rows of figures becomes as many. */
function withRows(table: GridTable): GridTable {
  const tops = edgesOf(table.cells, 1, table.box[3], ({ row }) => row);
  const cuts = new Map<number, readonly number[]>();
  const rowLines = new Map<number, readonly TextRow[]>();
  for (const [row] of tops.entries()) {
    const own = table.cells.filter((cell) => cell.row === row && cell.rowSpan === 1);
    const lines = rowsOf(own.flatMap(({ clusters }) => clusters)).map(textRow);
    const full = lines.filter(isRow);
    if (full.length < 2 || !areShared(full, own)) continue;
    const groups = rowsOfText(lines);
    const ys = groups.slice(1).map((group, at) => {
      const above = Math.max(...(groups[at] ?? []).map(({ bottom }) => bottom));
      return (above + Math.min(...group.map(({ top }) => top))) / 2;
    });
    if (ys.length > 0) cuts.set(row, ys);
    rowLines.set(row, full);
  }
  if (cuts.size === 0) return table;
  /** How many rows stand above each row of the grid. */
  const starts = [0];
  for (const [row] of tops.entries())
    starts.push((starts.at(-1) ?? 0) + 1 + (cuts.get(row)?.length ?? 0));
  const cells = table.cells.flatMap((cell): GridCell[] => {
    const row = starts[cell.row] ?? 0;
    const rowSpan = (starts[cell.row + cell.rowSpan] ?? 0) - row;
    const ys = cell.rowSpan === 1 ? cuts.get(cell.row) : undefined;
    const whole = { ...cell, row, rowSpan };
    if (ys === undefined) return [whole];
    const bands = [cell.box[1], ...ys, cell.box[3]];
    const parts = pairs(bands).map(([top, bottom], at) =>
      cell.clusters.filter((one) => {
        const middle = (one.top + one.bottom) / 2;
        return (at === 0 || middle >= top) && (at === ys.length || middle < bottom);
      }),
    );
    // One text beside the middle of many rows belongs to all of them.
    const isBeside = linesIn(cell).every(
      (line) =>
        !hasFigures(line) &&
        !(rowLines.get(cell.row) ?? []).some(
          ({ baseline, size }) => Math.abs(baseline - line.baseline) < size * 0.35,
        ),
    );
    if (isBeside && parts.filter((own) => own.length > 0).length === 1) return [whole];
    return parts.map((clusters, at) => ({
      ...cell,
      row: row + at,
      rowSpan: 1,
      clusters,
      box: [cell.box[0], bands[at] ?? 0, cell.box[2], bands[at + 1] ?? 0],
    }));
  });
  return { ...table, rows: starts.at(-1) ?? table.rows, cells };
}

/**
 * Whether the cells beside each other have their lines at the same heights, most of them in most lines. A head
 * whose cells wrap has them at heights of their own.
 */
function areShared(lines: readonly TextRow[], cells: readonly GridCell[]): boolean {
  const filled = cells.filter(({ clusters }) => clusters.some(isInk));
  const shares = lines.map(
    ({ baseline, size }) =>
      filled.filter(({ clusters }) =>
        clusters.some((one) => isInk(one) && Math.abs(one.baseline - baseline) < size * 0.35),
      ).length / filled.length,
  );
  return (medianOf(shares) ?? 0) >= 0.5;
}

/** Where the columns begin, or the rows. */
function edgesOf(
  cells: readonly GridCell[],
  side: 0 | 1,
  end: number,
  placeOf: (cell: GridCell) => number,
): number[] {
  const out: number[] = [];
  for (const cell of cells) out[placeOf(cell)] = cell.box[side];
  return Array.from(out, (value: number | undefined) => value ?? end);
}

const pairs = (all: readonly number[]): Range[] =>
  all.slice(1).map((to, at) => [all[at] ?? to, to]);
