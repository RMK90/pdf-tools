import type { Cell, Table } from '../blocks.ts';
import type { Box } from '../letter.ts';

/**
 * Tags can say of a table what its page does not show: that it is read from the left while its first cells stand
 * at the right, or that a head over three columns has one. With the layout, the places of the texts decide.
 */

export interface PlacedCell {
  readonly cell: Cell;
  readonly row: number;
  /** From the left of the page, also in a table that is read from the right. */
  readonly column: number;
  /** Around what stands in it. Undefined if that is nothing. */
  readonly inside: Box | undefined;
}

/** In points: how far a text can stand out of its cell. */
const OUT = 4;

/** The table read from the side at which the first cells of most rows stand. */
export function readFromItsSide(table: Table, cells: readonly PlacedCell[]): Table {
  let [fromLeft, fromRight] = [0, 0];
  for (const [at, { inside, row }] of cells.entries()) {
    const next = cells[at + 1];
    if (inside === undefined || next?.inside === undefined || next.row !== row) continue;
    if (inside[2] < next.inside[0] + 1) fromLeft++;
    else if (inside[0] > next.inside[2] - 1) fromRight++;
  }
  if (fromLeft + fromRight < 2 || fromLeft === fromRight) return table;
  const direction = fromRight > fromLeft ? 'rtl' : 'ltr';
  return direction === table.direction ? table : { ...table, direction };
}

/** Rows with cells beside their texts get them where the texts stand, over as many columns as these reach. */
export function fittedTo(
  table: Table,
  cells: readonly PlacedCell[],
  sides: readonly number[],
): Table {
  const count = table.columns.length;
  const sideAt = (nth: number) => sides[nth] ?? 0;
  const isOut = ({ inside, column, cell }: PlacedCell) =>
    inside !== undefined &&
    (inside[0] < sideAt(column) - OUT || inside[2] > sideAt(column + cell.columnSpan) + OUT);
  const rows = table.rows.map((row, nth): readonly Cell[] => {
    const own = cells.filter((one) => one.row === nth);
    // Cells that reach over several rows stand in the others as well.
    const isPlain =
      row.reduce((sum, cell) => sum + cell.columnSpan, 0) === count &&
      row.every(({ rowSpan }) => rowSpan === 1);
    if (!isPlain || !own.some(isOut)) return row;
    // Tags can also name the cells of a row in no order.
    const from = ({ inside }: PlacedCell) =>
      table.direction === 'rtl' ? -(inside?.[2] ?? 0) : (inside?.[0] ?? 0);
    const inked = own.filter(({ inside }) => inside !== undefined);
    const out: Cell[] = [];
    let next = 0;
    for (const { cell, inside } of inked.toSorted((a, b) => from(a) - from(b))) {
      if (inside === undefined) continue;
      const [left, , right] = inside;
      const near = Math.min(OUT, (right - left) / 4);
      const under = table.columns.flatMap((_, at) =>
        sideAt(at + 1) > left + near && sideAt(at) < right - near ? [at] : [],
      );
      const [low, high] = [under[0], under.at(-1)];
      if (low === undefined || high === undefined) return row;
      const first = table.direction === 'rtl' ? count - 1 - high : low;
      // Two texts over one column: then nobody knows.
      if (first < next) return row;
      for (; next < first; next++) out.push({ ...EMPTY });
      out.push({ ...cell, columnSpan: high - low + 1 });
      next = first + high - low + 1;
    }
    const covered = out.reduce((sum, cell) => sum + cell.columnSpan, 0);
    return [...out, ...Array.from({ length: count - covered }, () => ({ ...EMPTY }))];
  });
  return rows.every((row, nth) => row === table.rows[nth]) ? table : { ...table, rows };
}
const EMPTY: Cell = { columnSpan: 1, rowSpan: 1, blocks: [] };
