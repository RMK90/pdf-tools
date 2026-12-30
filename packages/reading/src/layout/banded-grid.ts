import type { Box } from '../letter.ts';
import type { GridTable } from './grids.ts';
import type { Banded } from './text-tables.ts';

/**
 * With the layout, a table with lines between its rows alone stays a table: the page shows where its rows end,
 * and a cell of many lines would be one long line of a text with tabs.
 */
export function asGrid({ box, rows, places }: Banded): GridTable | undefined {
  if (places === undefined) return undefined;
  const [left, , right] = box;
  const { columns, ys } = places;
  // The first and the last column reach to the ends of the lines.
  const xs = [left, ...columns.slice(0, -1).map(([, to]) => to), right];
  if (xs.some((x, at) => at > 0 && x <= (xs[at - 1] ?? 0))) return undefined;
  return {
    box,
    widths: columns.map((_, at) => (xs[at + 1] ?? 0) - (xs[at] ?? 0)),
    rows: rows.length,
    cells: rows.flatMap((cells, row) =>
      cells.map((clusters, column) => {
        const own: Box = [xs[column] ?? 0, ys[row] ?? 0, xs[column + 1] ?? 0, ys[row + 1] ?? 0];
        return { column, row, columnSpan: 1, rowSpan: 1, clusters, box: own };
      }),
    ),
  };
}
