import type { Cell, PictureBlock, Table } from '../blocks.ts';
import type { Box } from '../letter.ts';
import type { ObjectDraft } from './drafts.ts';
import { cellBlocks, directionOf, isRtlTable } from './blocks.ts';
import type { Grid, GridTable } from './grids.ts';
import type { Later } from './later.ts';
import { groupOf, isInk, type Line } from './lines.ts';
import { paragraphsOf, partsBelow } from './paragraphs.ts';
import { around, holdsBox, type PlacedPicture } from './parts.ts';

export const pictureBlock = ({ picture, box, description, turn }: PlacedPicture): PictureBlock => ({
  kind: 'picture',
  picture,
  box,
  ...(turn === undefined ? {} : { turn }),
  ...(description === undefined ? {} : { description }),
});

/** What stands in a cell. Its lines end where the cell ends, however short they all are. */
function inCell(
  lines: readonly Line[],
  [left, , right]: Box,
  isWide: boolean,
  pictures: readonly PlacedPicture[],
): Cell['blocks'] {
  const first = lines[0];
  const edges = first?.isRtl === true ? ([-right, -left] as const) : ([left, right] as const);
  const drafts = partsBelow(lines).flatMap((part) =>
    isWide ? paragraphsOf(part) : paragraphsOf(part, inset(part, edges)),
  );
  return [...cellBlocks(drafts), ...pictures.map(pictureBlock)];
}
/** Lines that all fill their cell are one paragraph. */
function asOne(lines: readonly Line[]): Line[] {
  const [left, , right] = around(lines.map(({ box }) => box));
  return lines.map((line) => ({ ...line, box: [left, line.box[1], right, line.box[3]] }));
}
/** The text of a cell keeps the same room at both of its sides. */
function inset(lines: readonly Line[], [start, end]: readonly [number, number]) {
  const starts = lines.map(({ box, isRtl }) => (isRtl ? -box[2] : box[0]));
  const room = Math.max(0, Math.min(...starts) - start);
  const own = Math.max(...lines.map(({ box, isRtl }) => (isRtl ? -box[0] : box[2])));
  return [start + room, Math.max(own, end - Math.min(room, (end - start) * 0.1))] as const;
}

/** A table whose cells are known, by lines or by their places. Call the answer when the lines have been read. */
export function ruledTable(
  { box, widths, rows, cells, headRows }: GridTable,
  isRtlPage: boolean,
  pictures: readonly PlacedPicture[],
  later: Later,
): () => ObjectDraft {
  const waiting = cells.map((cell) => ({
    cell,
    lines: later.add([groupOf(cell.clusters, isRtlPage)]),
  }));
  return () => {
    const read = waiting.map(({ cell, lines }) => ({ cell, lines: lines().flat() }));
    const isRtl = isRtlTable(
      read.flatMap(({ lines }) => lines),
      isRtlPage,
    );
    const inOrder = (all: readonly number[]) => (isRtl ? all.toReversed() : all);
    const sum = widths.reduce((all, width) => all + width, 0);
    const block: Table = {
      kind: 'table',
      direction: directionOf(isRtl),
      columns: inOrder(widths.map((width) => width / sum)),
      rows: Array.from({ length: rows }, (_, row) => {
        const own = read.filter(({ cell }) => cell.row === row);
        own.sort((a, b) => (a.cell.column - b.cell.column) * (isRtl ? -1 : 1));
        return own.map(({ cell, lines }): Cell => ({
          columnSpan: cell.columnSpan,
          rowSpan: cell.rowSpan,
          blocks: inCell(
            cell.isOneText === true ? asOne(lines) : lines,
            cell.box,
            cell.columnSpan > 1,
            pictures.filter((picture) => holdsBox(cell.box, picture.box)),
          ),
        }));
      }),
      headRows:
        headRows ??
        headRowsOf(
          Array.from({ length: rows }, (_, row) =>
            read.filter(({ cell }) => cell.row === row).flatMap(({ lines }) => lines),
          ),
        ),
    };
    return { kind: 'object', block, box };
  };
}

/** Without tags, a first row in bold above others that are not is the head. */
function headRowsOf(rows: readonly (readonly Line[])[]): number {
  const isBold = (lines: readonly Line[] = []) =>
    lines.length > 0 && lines.every((line) => line.isBold);
  return isBold(rows[0]) && rows.slice(1).some((lines) => lines.length > 0 && !isBold(lines))
    ? 1
    : 0;
}

export interface TaggedCell {
  readonly lines: readonly Line[];
  readonly box: Box | undefined;
  readonly columnSpan: number;
  readonly rowSpan: number;
  readonly isHead: boolean;
}

/** A table that the tags name. Undefined if they do not say where its cells are. */
export function taggedTable(
  rows: readonly (readonly TaggedCell[])[],
  isRtlPage: boolean,
  grids: readonly Grid[] = [],
): Table | undefined {
  const lines = rows.flat().flatMap((cell) => cell.lines);
  const isRtl = isRtlTable(lines, isRtlPage);
  const read = isFromLeft(rows) && isRtl ? rows.map((cells) => cells.toReversed()) : rows;
  const count = Math.max(0, ...read.map((cells) => sumOf(cells.map((cell) => cell.columnSpan))));
  if (count === 0) return undefined;
  /** How far down each column is taken by a cell from above. */
  let covered = Array.from({ length: count }, () => 0);
  const places: (Box | undefined)[] = Array.from({ length: count }, () => undefined);
  const out: Cell[][] = [];
  for (const [at, cells] of read.entries()) {
    const free = covered.map((left) => left === 0);
    covered = covered.map((left) => Math.max(0, left - 1));
    const own: Cell[] = [];
    let column = 0;
    const empty = (): Cell => ({ columnSpan: 1, rowSpan: 1, blocks: [] });
    const skip = () => {
      while (column < count && free[column] !== true) column++;
    };
    const missing = free.filter(Boolean).length - sumOf(cells.map((cell) => cell.columnSpan));
    let toFill = Math.max(0, missing);
    for (const cell of cells) {
      skip();
      // A row with fewer cells than the others: this one stands under the column where its text is.
      while (toFill > 0 && column < count && isPast(cell.box, places, column, isRtl)) {
        own.push(empty());
        toFill--;
        column++;
        skip();
      }
      let span = 0;
      while (span < cell.columnSpan && free[column + span] === true) span++;
      if (span === 0) return undefined;
      const rowSpan = Math.min(cell.rowSpan, read.length - at);
      if (cell.columnSpan === 1 && cell.box !== undefined) places[column] ??= cell.box;
      for (let more = 0; more < span; more++) covered[column + more] = rowSpan - 1;
      own.push({
        columnSpan: span,
        rowSpan,
        blocks: cell.box === undefined ? [] : inCell(cell.lines, cell.box, true, []),
      });
      column += span;
    }
    while (column < count) {
      if (free[column] === true) own.push(empty());
      column++;
    }
    out.push(own);
  }
  const heads = read.findIndex((cells) => !cells.every(({ isHead }) => isHead));
  return {
    kind: 'table',
    direction: directionOf(isRtl),
    columns: drawnShares(places, isRtl, grids) ?? sharesOf(places, isRtl),
    rows: out,
    headRows: heads < 0 ? 0 : heads,
  };
}
const sumOf = (all: readonly number[]) => all.reduce((sum, one) => sum + one, 0);

/** Some programs write the cells of an Arabic row from the left, as they are drawn. */
function isFromLeft(rows: readonly (readonly TaggedCell[])[]): boolean {
  let [fromLeft, all] = [0, 0];
  for (const cells of rows) {
    const boxes = cells.flatMap(({ box }) => (box === undefined ? [] : [box]));
    const [first, last] = [boxes[0], boxes.at(-1)];
    if (first === undefined || last === undefined || first === last) continue;
    all++;
    if (first[0] < last[0]) fromLeft++;
  }
  return fromLeft * 2 > all;
}

/** Whether the text of a cell begins after the column that is next, where the rows above have it. */
function isPast(
  box: Box | undefined,
  places: readonly (Box | undefined)[],
  column: number,
  isRtl: boolean,
): boolean {
  const next = places.slice(column + 1).find((place) => place !== undefined);
  const here = places[column];
  if (box === undefined || next === undefined || here === undefined) return false;
  const middle = ([left, , right]: Box) => (left + right) / 2;
  const [own, one, other] = [middle(box), middle(here), middle(next)];
  return Math.abs(own - other) < Math.abs(own - one) && (isRtl ? own < one : own > one);
}

/** How wide the columns are, from the lines between them, if the page has one for each. */
function drawnShares(
  places: readonly (Box | undefined)[],
  isRtl: boolean,
  grids: readonly Grid[],
): number[] | undefined {
  const boxes = places.filter((box) => box !== undefined);
  const middles = boxes.map(([left, top, right, bottom]) => [
    (left + right) / 2,
    (top + bottom) / 2,
  ]);
  const grid = grids.find(
    ({ xs, box: [left, top, right, bottom] }) =>
      xs.length === places.length + 1 &&
      middles.every(([x = 0, y = 0]) => x > left && x < right && y > top && y < bottom),
  );
  if (grid === undefined || boxes.length === 0) return undefined;
  const widths = grid.xs.slice(1).map((x, at) => x - (grid.xs[at] ?? 0));
  const sum = sumOf(widths);
  return (isRtl ? widths.toReversed() : widths).map((width) => width / sum);
}

/** How wide the columns are, from where their texts begin. */
function sharesOf(places: readonly (Box | undefined)[], isRtl: boolean): number[] {
  const starts = places.map((box) => (box === undefined ? undefined : isRtl ? -box[2] : box[0]));
  const last = places.at(-1);
  const end = last === undefined ? undefined : isRtl ? -last[0] : last[2];
  const widths = starts.map((start, at) => (starts[at + 1] ?? end ?? NaN) - (start ?? NaN));
  if (!widths.every((width) => width > 0)) return places.map(() => 1 / places.length);
  // The last cells can be short. No column is so narrow that nothing can stand in it.
  const least = Math.max(...widths) / 12;
  const wide = widths.map((width) => Math.max(width, least));
  const sum = sumOf(wide);
  return wide.map((width) => width / sum);
}

export const hasText = (lines: readonly Line[]): boolean =>
  lines.some(({ cells }) => cells.some(({ letters }) => letters.some(isInk)));
