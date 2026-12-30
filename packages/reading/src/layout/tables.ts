import type { Cell, PictureBlock, Table } from '../blocks.ts';
import type { Cluster } from '../clusters.ts';
import type { Box } from '../letter.ts';
import type { ObjectDraft } from './drafts.ts';
import { cellBlocks, directionOf, isRtlTable } from './blocks.ts';
import { cellsByLines } from './cells-by-lines.ts';
import { medianOf } from './figures.ts';
import { nearestGroups } from './free-tables.ts';
import type { Grid, GridTable } from './grids.ts';
import type { Later } from './later.ts';
import { groupOf, isInk, lettersIn, type Line, type RowGroup } from './lines.ts';
import { looseOf, type LooseText } from './loose-text.ts';
import { paragraphsOf, partsBelow } from './paragraphs.ts';
import { around, holdsBox, turned, type PlacedPicture } from './parts.ts';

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
/** The blocks of text that runs another way than the page, such as a name that stands upright. */
const turnedBlocks = (groups: readonly (readonly Line[])[]): Cell['blocks'] =>
  groups.flatMap((lines) => {
    if (lines.length === 0) return [];
    const by = lettersIn(lines[0] as Line)[0]?.letter.turn ?? 0;
    return inCell(asOne(lines), around(lines.map(({ box }) => box)), true, []).map((block) => {
      const loose =
        block.kind === 'heading' || block.kind === 'paragraph' ? looseOf(block) : undefined;
      if (loose === undefined) return block;
      const way = ((Math.round(by) % 360) + 360) % 360;
      const layout: LooseText = {
        ...{ ...loose, box: turned(loose.box, by) },
        ...(way === 90 || way === 270 ? { turn: way } : {}),
      };
      return { ...block, layout };
    });
  });
/** A group for each way in which it runs. */
export const turnedGroups = (clusters: readonly Cluster[], isRtlPage: boolean): RowGroup[] =>
  [...Map.groupBy(clusters, ({ letter }) => letter.turn).values()].map((own) =>
    groupOf(own, isRtlPage),
  );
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
    turned: cell.turned === undefined ? undefined : later.add(turnedGroups(cell.turned, isRtlPage)),
  }));
  return () => {
    const read = waiting.map(({ cell, lines, turned }) => ({
      cell,
      lines: lines().flat(),
      turned: turned?.() ?? [],
    }));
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
        return own.map(({ cell, lines, turned }): Cell => ({
          columnSpan: cell.columnSpan,
          rowSpan: cell.rowSpan,
          blocks: [
            ...inCell(
              cell.isOneText === true ? asOne(lines) : lines,
              cell.box,
              cell.columnSpan > 1,
              pictures.filter((picture) => holdsBox(cell.box, picture.box)),
            ),
            ...turnedBlocks(turned),
          ],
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
  /** Text in it that runs another way than the page, a group for each way. */
  readonly turned?: readonly (readonly Line[])[];
  /** Of its level text. */
  readonly box: Box | undefined;
  /** Of all that is in it. */
  readonly place?: Box | undefined;
  readonly columnSpan: number;
  readonly rowSpan: number;
  readonly isHead: boolean;
}

const blocksIn = ({ lines, box, turned = [] }: TaggedCell): Cell['blocks'] => [
  ...(box === undefined ? [] : inCell(lines, box, true, [])),
  ...turnedBlocks(turned),
];
const placeOf = ({ place, box }: TaggedCell) => place ?? box;
const EMPTY = { lines: [], box: undefined, columnSpan: 1, rowSpan: 1 } as const;

/**
 * A table that the tags name. Undefined if they do not say where its cells are. Some programs write a heading
 * over several columns and do not say so: then a row is too short, and the lines on the page are asked, or
 * else the places of the words.
 */
export function taggedTable(
  rows: readonly (readonly TaggedCell[])[],
  isRtlPage: boolean,
  grids: readonly Grid[] = [],
  rules: readonly Box[] = [],
): Table | undefined {
  const lines = rows.flat().flatMap((cell) => cell.lines);
  const isRtl = isRtlTable(lines, isRtlPage);
  const said = isFromLeft(rows) && isRtl ? rows.map((cells) => cells.toReversed()) : rows;
  const count = Math.max(0, ...said.map((cells) => sumOf(cells.map((cell) => cell.columnSpan))));
  if (count === 0) return undefined;
  if (hasShortRow(said, count)) {
    const found = inDrawnCells(said, rules, isRtl);
    if (found !== undefined) return found;
  }
  const read = withHeadsPlaced(said, count, isRtl, rules);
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
        blocks: blocksIn(cell),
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

/** Whether a row has fewer cells than the table has columns, with those that reach down into it. */
function hasShortRow(rows: readonly (readonly TaggedCell[])[], count: number): boolean {
  /** How many columns the cells above take in each row. */
  const covered = rows.map(() => 0);
  return rows.some((cells, at) => {
    for (const { rowSpan, columnSpan } of cells)
      for (let below = at + 1; below < Math.min(rows.length, at + rowSpan); below++)
        covered[below] = (covered[below] ?? 0) + columnSpan;
    return sumOf(cells.map(({ columnSpan }) => columnSpan)) + (covered[at] ?? 0) < count;
  });
}

/** The cells of the tags in the lines that are drawn around them. Undefined if the two do not fit. */
function inDrawnCells(
  rows: readonly (readonly TaggedCell[])[],
  rules: readonly Box[],
  isRtl: boolean,
): Table | undefined {
  const filled = rows
    .map((row) =>
      row.flatMap((cell) => {
        const place = placeOf(cell);
        return place === undefined ? [] : [{ cell, place }];
      }),
    )
    .filter((row) => row.length > 0);
  const found = cellsByLines(
    filled.map((row) => row.map(({ place }) => place)),
    rules,
  );
  if (found === undefined) return undefined;
  const { places, widths } = found;
  // Where the tags have all cells of most rows, more columns are the room between two shades.
  const count = Math.max(...rows.map((row) => sumOf(row.map(({ columnSpan }) => columnSpan))));
  const isWhole = (row: (typeof rows)[number]) =>
    row.length === count && row.every((cell) => cell.lines.length > 0);
  if (widths.length > count && rows.filter(isWhole).length * 2 > rows.length) return undefined;
  let headRows = Math.max(
    0,
    filled.findIndex((row) => !row.every(({ cell }) => cell.isHead)),
  );
  // A name that reaches further down than its row takes the rows beside it with it.
  for (const { row, rowSpan } of places.flat())
    if (row < headRows) headRows = Math.max(headRows, row + rowSpan);
  // Names alone are no head of anything.
  if (headRows >= filled.length) headRows = 0;
  const taken = filled.map(() => new Set<number>());
  for (const { row, column, rowSpan, columnSpan } of places.flat())
    for (const line of taken.slice(row, row + rowSpan))
      for (let more = 0; more < columnSpan; more++) line.add(column + more);
  const sum = sumOf(widths);
  const shares = widths.map((width) => width / sum);
  return {
    kind: 'table',
    direction: directionOf(isRtl),
    columns: isRtl ? shares.toReversed() : shares,
    rows: filled.map((row, at) => {
      const own = row.map(({ cell }, nth) => ({
        ...(places[at]?.[nth] ?? { column: 0, rowSpan: 1, columnSpan: 1 }),
        blocks: blocksIn(cell),
      }));
      const empty = widths.flatMap((_, column) =>
        taken[at]?.has(column) === true
          ? []
          : [{ column, rowSpan: 1, columnSpan: 1, blocks: [] as Cell['blocks'] }],
      );
      return [...own, ...empty]
        .sort((a, b) => (a.column - b.column) * (isRtl ? -1 : 1))
        .map(({ columnSpan, rowSpan, blocks }): Cell => ({ columnSpan, rowSpan, blocks }));
    }),
    headRows,
  };
}

/**
 * The columns between the upright lines beside each name, where lines part the names. Undefined if they do
 * not part them all.
 */
function betweenLines(
  names: readonly Box[],
  columns: readonly (readonly [left: number, right: number])[],
  rules: readonly Box[],
): { readonly column: number; readonly columnSpan: number }[] | undefined {
  const laid = names.map(([left, top, right, bottom]) => {
    const [x, y] = [(left + right) / 2, (top + bottom) / 2];
    const lines = rules
      .filter((rule) => rule[1] <= y && rule[3] >= y && rule[3] - rule[1] > rule[2] - rule[0])
      .map((rule) => (rule[0] + rule[2]) / 2);
    const from = Math.max(...lines.filter((line) => line <= x));
    const to = Math.min(...lines.filter((line) => line > x));
    const own = columns.flatMap((range, at) => {
      const middle = (range[0] + range[1]) / 2;
      return middle > from && middle < to ? [at] : [];
    });
    return { column: own[0] ?? 0, columnSpan: own.length };
  });
  const areParted = laid.every(
    ({ column, columnSpan }, at) =>
      columnSpan > 0 && column >= (laid[at - 1]?.column ?? 0) + (laid[at - 1]?.columnSpan ?? 0),
  );
  return areParted ? laid : undefined;
}

/** Puts the names of a head that is too short over the columns that they are nearest to. */
function withHeadsPlaced(
  rows: readonly (readonly TaggedCell[])[],
  count: number,
  isRtl: boolean,
  rules: readonly Box[],
): readonly (readonly TaggedCell[])[] {
  const isPlain = (cells: readonly TaggedCell[]) =>
    cells.every(({ columnSpan, rowSpan }) => columnSpan === 1 && rowSpan === 1);
  const isFull = (cells: readonly TaggedCell[]) => isPlain(cells) && cells.length === count;
  const heads = rows.findIndex(isFull);
  if (heads < 1 || !rows.slice(0, heads).every(isPlain)) return rows;
  const full = rows.filter(isFull);
  const filled = Array.from({ length: count }, (_, column) => {
    const boxes = full.map((cells) => cells[column]?.box).filter((box) => box !== undefined);
    // A "-" for a number that is missing says little of how wide the column is.
    const most = Math.max(...boxes.map(([left, , right]) => right - left));
    const wide = boxes.filter(([left, , right]) => right - left > most / 2);
    const [left, right] = [0, 2].map((side) => medianOf(wide.map((box) => box[side] ?? 0)));
    return left === undefined || right === undefined ? undefined : ([left, right] as const);
  }).filter((range) => range !== undefined);
  if (filled.length < count) return rows;
  const fromLeft = isRtl ? filled.toReversed() : filled;
  return rows.map((cells, at) => {
    const own = cells.flatMap((cell) => {
      const place = placeOf(cell);
      return place === undefined ? [] : [{ cell, place, left: place[0], right: place[2] }];
    });
    // One name alone is a title.
    if (at >= heads || own.length < 2) return cells;
    own.sort((a, b) => a.left + a.right - b.left - b.right);
    // The names of the rows have no part in a name over several columns, unless one reaches them.
    const [first = [0, 0] as const] = filled;
    const isOverFirst = own.some(({ left, right }) => left < first[1] && right > first[0]);
    const from = isOverFirst ? 0 : 1;
    const lined = betweenLines(
      own.map(({ place }) => place),
      fromLeft,
      rules,
    );
    const laid =
      lined ??
      nearestGroups(
        own.map(({ left, right }) => ({ left, right, clusters: [], isFigure: false })),
        { filled: isRtl ? fromLeft.slice(0, count - from) : fromLeft.slice(from) },
      ).map((one) => ({ ...one, column: one.column + (isRtl ? 0 : from) }));
    const isHead = cells.every((cell) => cell.isHead);
    const out: TaggedCell[] = [];
    for (let column = 0; column < count;) {
      const nth = laid.findIndex((one) => one.column === column);
      const cell = own[nth]?.cell;
      const columnSpan = laid[nth]?.columnSpan ?? 1;
      out.push(cell === undefined ? { ...EMPTY, isHead } : { ...cell, columnSpan });
      column += columnSpan;
    }
    return isRtl ? out.reverse() : out;
  });
}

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
