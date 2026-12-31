import type { Cluster } from '../clusters.ts';
import type { Box } from '../letter.ts';
import type { GridTable } from './grids.ts';
import { isInk } from './lines.ts';
import type { Banded } from './text-tables.ts';

/**
 * With the layout, a table with lines between its rows alone stays a table: the page shows where its rows end,
 * and a cell of many lines would be one long line of a text with tabs.
 */
export function asGrid({ box, rows: bands, places }: Banded): GridTable | undefined {
  if (places === undefined || bands.some(isCut)) return undefined;
  const [left, , right] = box;
  const { columns } = places;
  const { rows, ys } = withoutStrokes(bands, places.ys);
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

type Rows = Banded['rows'];
/** In points. No line of text fits into so little. */
const STROKE = 8;

/** A thick stroke is drawn with a line on either side. What is between these is no row, but the line itself. */
function withoutStrokes(bands: Rows, places: readonly number[]): { rows: Rows; ys: number[] } {
  const ys = places.slice(0, 1);
  const rows = bands.filter((cells, at) => {
    const [above, below] = [places[at] ?? 0, places[at + 1] ?? 0];
    const isStroke = below - above < STROKE && !cells.flat().some(isInk);
    if (isStroke) ys[ys.length - 1] = (above + below) / 2;
    else ys.push(below);
    return !isStroke;
  });
  return { rows, ys };
}

/** In shares of the size: less room than this is between two words of one text. */
const WORDS = 0.7;

/** Whether a text runs from one cell into the next. The lines of a chart can pass for those of a table. */
const isCut = (cells: readonly (readonly Cluster[])[]): boolean =>
  cells.slice(1).some((next, at) => {
    const own = (cells[at] ?? []).filter(isInk);
    return next.some(
      (one) =>
        isInk(one) &&
        own.some(
          (other) =>
            other.baseline === one.baseline &&
            one.left - other.right < one.size * WORDS &&
            one.left > other.left,
        ),
    );
  });
