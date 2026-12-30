import type { Cluster } from '../clusters.ts';
import type { Row } from '../lines.ts';
import { isFigure, medianOf, textOf, textRow, type Place, type TextRow } from './figures.ts';
import type { GridCell, GridTable } from './grids.ts';
import { isInk } from './lines.ts';

/**
 * Many tables have lines around every row but the last: the total stands under them. Such a row belongs to the
 * table if its figures stand under those of the table, and if it is as near as a row of it would be. In doubt
 * it does not, since a line of text in a table is worse than a total below it.
 */

/** Figures in a column before anyone asks what stands under them, and the share of its cells. */
const LEAST = 2;
const MOST_OF = 0.6;
/** Shares of the size of the letters. */
const ALIGNED = 0.6;
const APART = 1.5;
/** In letters. */
const LONG_NAME = 40;
const NAMES = 2;
/** A sum, a discount, a tax and a total. */
const MOST_ROWS = 4;

interface Column {
  readonly left: number;
  readonly right: number;
  /** Where most of its figures begin and end. Undefined if it has none. */
  readonly figures: { readonly left: number; readonly right: number } | undefined;
}

export interface Extended {
  readonly table: GridTable;
  /** What was below it and is in it now. */
  readonly taken: readonly Cluster[];
}

export function withRowsBelow(table: GridTable, rows: readonly Row[]): Extended {
  const columns = columnsOf(table);
  if (columns === undefined || !columns.some(({ figures }) => figures !== undefined))
    return { table, taken: [] };
  const heights = table.cells
    .filter(({ rowSpan }) => rowSpan === 1)
    .map(({ box }) => box[3] - box[1]);
  const step = medianOf(heights) ?? 0;
  const [left, , right] = table.box;
  let own = table;
  const taken: Cluster[] = [];
  for (const row of rows) {
    const inside = row.filter((part) => part.some((one) => one.right > left && one.left < right));
    if (inside.length === 0) continue;
    const line = textRow(inside);
    const [, , , bottom] = own.box;
    if (line.baseline <= bottom) continue;
    const room = Math.min(Math.max(step - line.size * 0.7, 0) + 2, line.size * APART);
    const placed = line.top - bottom > room ? undefined : placesIn(line, columns);
    if (placed === undefined) break;
    const end = line.bottom + Math.max(1, line.top - bottom);
    own = {
      ...own,
      box: [left, own.box[1], right, end],
      rows: own.rows + 1,
      cells: [
        ...own.cells,
        ...columns.map((column, at): GridCell => ({
          row: own.rows,
          column: at,
          rowSpan: 1,
          columnSpan: 1,
          clusters: placed.get(at)?.clusters ?? [],
          box: [column.left, bottom, column.right, end],
        })),
      ],
    };
    taken.push(...inside.flat());
  }
  // More are a table that has lines around its first rows alone, and the words say where it ends.
  return own.rows - table.rows > MOST_ROWS ? { table, taken: [] } : { table: own, taken };
}

/** Undefined if a column has no cell of its own that would say where it is. */
function columnsOf({ widths, cells }: GridTable): Column[] | undefined {
  const columns = widths.map((_, at): Column | undefined => {
    const own = cells.filter(({ column, columnSpan }) => column === at && columnSpan === 1);
    const [left, right] = [0, 2].map((side) => medianOf(own.map(({ box }) => box[side] ?? 0)));
    if (left === undefined || right === undefined) return undefined;
    const filled = own
      .map(({ clusters }) => clusters.filter(isInk))
      .filter((all) => all.length > 0);
    // The first of them can be its name.
    const figures = filled.filter((all) => isFigure(textOf(all)));
    const hasFigures = figures.length >= LEAST && figures.length >= (filled.length - 1) * MOST_OF;
    const edge = (of: (all: readonly Cluster[]) => number) => medianOf(figures.map(of)) ?? 0;
    return {
      left,
      right,
      figures: hasFigures
        ? {
            left: edge((all) => Math.min(...all.map((one) => one.left))),
            right: edge((all) => Math.max(...all.map((one) => one.right))),
          }
        : undefined,
    };
  });
  return columns.every((column) => column !== undefined) ? columns : undefined;
}

const middleOf = ({ left, right }: { readonly left: number; readonly right: number }) =>
  (left + right) / 2;

/** The column of each place, if this is a row of the table. */
function placesIn(
  { places, size }: TextRow,
  columns: readonly Column[],
): Map<number, Place> | undefined {
  const names = places.filter((place) => !place.isFigure);
  if (places.length < 2 || names.length === places.length || names.length > NAMES) return undefined;
  const found = new Map<number, Place>();
  for (const place of places) {
    const isIn = ({ left, right }: Column) => middleOf(place) >= left && middleOf(place) <= right;
    const at = columns.findIndex(isIn);
    const { figures } = columns[at] ?? {};
    if (at < 0 || found.has(at)) return undefined;
    if (place.isFigure) {
      const isUnder =
        figures !== undefined &&
        [
          place.left - figures.left,
          place.right - figures.right,
          middleOf(place) - middleOf(figures),
        ].some((away) => Math.abs(away) < size * ALIGNED);
      if (!isUnder) return undefined;
    } else if (place.clusters.length > LONG_NAME) return undefined;
    found.set(at, place);
  }
  return found;
}
