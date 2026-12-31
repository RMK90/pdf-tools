import type { Cluster } from '../clusters.ts';
import type { Box } from '../letter.ts';
import { isInk, widthOf } from './lines.ts';
import { around, holds, holdsBox } from './parts.ts';

/** Ruled lines that touch, with at least two rows and two columns between them. */
export interface Grid {
  readonly box: Box;
  readonly xs: readonly number[];
  readonly ys: readonly number[];
  readonly rules: readonly Box[];
}

/** In points. */
const THIN = 2.5;
const NEAR = 3;
const TOUCHES = 2;
export const isAcross = (rule: Box): boolean => rule[3] - rule[1] <= THIN && widthOf(rule) > THIN;

/** Places that differ by less than three points are one. */
export function mergedPlaces(values: readonly number[]): number[] {
  const out: number[] = [];
  for (const value of values.toSorted((a, b) => a - b))
    if (value - (out.at(-1) ?? -Infinity) > NEAR) out.push(value);
  return out;
}

export function gridsOf(rules: readonly Box[]): Grid[] {
  return groupsOf(rules).flatMap((group) => {
    const box = around(group);
    // The sides of a table may be open: there the lines between its rows end.
    const xs = mergedPlaces([
      box[0],
      ...group.filter((rule) => !isAcross(rule)).map(([left]) => left),
      box[2],
    ]);
    const ys = mergedPlaces(group.filter(isAcross).map(([, top]) => top));
    return xs.length < 3 || ys.length < 3 ? [] : [{ box, xs, ys, rules: group }];
  });
}

/** Lines that touch each other, however long the chain. */
function groupsOf(rules: readonly Box[]): Box[][] {
  const sorted = rules.toSorted((a, b) => a[1] - b[1]);
  const owner = sorted.map((_, at) => at);
  const ownerOf = (at: number): number => {
    let own = at;
    while (owner[own] !== own) own = owner[own] = owner[owner[own] ?? own] ?? own;
    return own;
  };
  let active: number[] = [];
  for (const [at, [left, top, right]] of sorted.entries()) {
    active = active.filter((other) => (sorted[other]?.[3] ?? 0) + TOUCHES >= top);
    for (const other of active) {
      const [from = 0, , to = 0] = sorted[other] ?? [];
      if (from <= right + TOUCHES && left <= to + TOUCHES) owner[ownerOf(at)] = ownerOf(other);
    }
    active.push(at);
  }
  const groups = new Map<number, Box[]>();
  for (const [at, rule] of sorted.entries()) {
    const own = groups.get(ownerOf(at));
    if (own === undefined) groups.set(ownerOf(at), [rule]);
    else own.push(rule);
  }
  return [...groups.values()];
}

export interface GridCell {
  readonly column: number;
  readonly row: number;
  readonly columnSpan: number;
  readonly rowSpan: number;
  readonly clusters: readonly Cluster[];
  /** Between its lines. */
  readonly box: Box;
  /** Text in it that runs another way than the page, such as a name that stands upright over its column. */
  readonly turned?: readonly Cluster[];
  /** Without lines around it: all its lines of text are one, however far in they begin. */
  readonly isOneText?: boolean;
}
export interface GridTable {
  readonly box: Box;
  /** From the left. */
  readonly widths: readonly number[];
  readonly rows: number;
  readonly cells: readonly GridCell[];
  /** If the places of the words say it. */
  readonly headRows?: number;
}

/** A frame around a page has few cells with much text. A table is not read through that. */
const FRAME = 500;
/** Lines that belong to no table cut through words. Two such cuts are chance, but not among a few letters. */
const CUTS = 2;
const CUT_SHARE = 0.04;

/** The lines of a map or of a chart make more than any table has on a page. */
const MOST_CELLS = 4000;

/** Text that runs another way than most of its page, with where it stands among the rest. */
export type Turned = ReadonlyMap<Cluster, Box>;

/** Those that stand in a box, by the way in which they run. */
export function turnedIn(box: Box, turned: Turned): Cluster[] {
  const own: Cluster[] = [];
  for (const [one, place] of turned) if (holdsBox(box, place)) own.push(one);
  return own;
}

/** The same table, with the turned text in its cells. */
export const withTurned = (table: GridTable, turned: Turned): GridTable =>
  turned.size === 0
    ? table
    : {
        ...table,
        cells: table.cells.map((cell) => {
          const own = turnedIn(cell.box, turned);
          return own.some(isInk) || cell.turned !== undefined ? { ...cell, turned: own } : cell;
        }),
      };

/**
 * Cells without a line between them are one. Undefined if this is no table. A row or a column that holds
 * turned text alone is one too, but such text alone makes no table.
 */
export function tableIn(
  grid: Grid,
  clusters: readonly Cluster[],
  turned: Turned = new Map(),
  { cuts: mostCuts, letters: mostLetters } = { cuts: CUTS, letters: FRAME },
): GridTable | undefined {
  const { xs, ys } = grid;
  const [columns, rows] = [xs.length - 1, ys.length - 1];
  if (columns * rows > MOST_CELLS || !clusters.some(isInk)) return undefined;
  const ownerOf = joinedCells(grid);
  const texts = Array.from({ length: columns * rows }, (): Cluster[] => []);
  let cuts = 0;
  let last: { one: Cluster; cell: number } | undefined;
  const cellAt = (x: number, y: number) => {
    const column = xs.findLastIndex((from) => x >= from);
    const row = ys.findLastIndex((from) => y >= from);
    const within = (at: number, count: number) => Math.min(Math.max(at, 0), count - 1);
    return ownerOf(within(row, rows) * columns + within(column, columns));
  };
  for (const one of clusters) {
    const cell = cellAt((one.left + one.right) / 2, (one.top + one.bottom) / 2);
    texts[cell]?.push(one);
    if (!isInk(one)) continue;
    if (last !== undefined && last.cell !== cell && last.one.baseline === one.baseline) {
      const gap = Math.max(one.left - last.one.right, last.one.left - one.right);
      if (gap < one.size * 0.1 && ++cuts > mostCuts) return undefined;
    }
    last = { one, cell };
  }
  if (cuts > clusters.filter(isInk).length * CUT_SHARE) return undefined;
  const isUsed = (cell: number) => texts[cell]?.some(isInk) === true;
  /** Cells with turned text. */
  const others = new Set<number>();
  for (const [one, [left, top, right, bottom]] of turned) {
    const [x, y] = [(left + right) / 2, (top + bottom) / 2];
    if (isInk(one) && holdsBox(grid.box, [x, y, x, y])) others.add(cellAt(x, y));
  }
  const whole = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (__, column) => ownerOf(row * columns + column)),
  );
  const level = withoutSecondLines(whole, xs, ys, isUsed);
  if (level.field.length < 2 || level.across.length < 2) return undefined;
  const { field, across } =
    others.size === 0
      ? level
      : withoutSecondLines(whole, xs, ys, (cell) => isUsed(cell) || others.has(cell));

  /** The last column and row that a cell reaches. */
  const ends = new Map<number, readonly [column: number, row: number]>();
  for (let at = 0; at < columns * rows; at++) {
    const [column, row] = ends.get(ownerOf(at)) ?? [0, 0];
    ends.set(ownerOf(at), [
      Math.max(column, at % columns),
      Math.max(row, Math.floor(at / columns)),
    ]);
  }
  const cells: GridCell[] = [];
  for (const cell of new Set(field.flat())) {
    const own = field.flatMap((line, row) =>
      line.flatMap((other, column) => (other === cell ? [{ row, column }] : [])),
    );
    const [top, left] = [own[0]?.row ?? 0, Math.min(...own.map(({ column }) => column))];
    const rowSpan = (own.at(-1)?.row ?? 0) - top + 1;
    const columnSpan = Math.max(...own.map(({ column }) => column)) - left + 1;
    // An L of cells is no cell: there is a line missing, or one too many.
    if (own.length !== rowSpan * columnSpan) return undefined;
    const [column, row] = ends.get(cell) ?? [0, 0];
    cells.push({
      row: top,
      column: left,
      rowSpan,
      columnSpan,
      clusters: texts[cell] ?? [],
      box: [
        xs[cell % columns] ?? 0,
        ys[Math.floor(cell / columns)] ?? 0,
        xs[column + 1] ?? 0,
        ys[row + 1] ?? 0,
      ],
    });
  }
  const used = cells.filter(({ clusters: own }) => own.some(isInk));
  if (clusters.length / used.length >= mostLetters) return undefined;
  return { box: grid.box, widths: across, rows: field.length, cells };
}

/** A row or a column of which no cell stands in it alone, with text, is only a second line. */
function withoutSecondLines(
  whole: readonly (readonly number[])[],
  xs: readonly number[],
  ys: readonly number[],
  isUsed: (cell: number) => boolean,
) {
  const isNeeded = (own: readonly number[], all: readonly (readonly number[])[]) =>
    own.some((cell) => isUsed(cell) && all.every((line) => line === own || !line.includes(cell)));
  let rows = whole.slice(0, ys.length - 1);
  for (let row = rows.length - 1; row >= 0; row--)
    if (!isNeeded(rows[row] ?? [], rows)) rows = rows.toSpliced(row, 1);
  let across = xs.slice(1).map((to, at) => to - (xs[at] ?? to));
  let turned = across.map((_, column) => rows.map((row) => row[column] ?? 0));
  for (let column = turned.length - 1; column >= 0; column--)
    if (!isNeeded(turned[column] ?? [], turned)) {
      turned = turned.toSpliced(column, 1);
      across = across.toSpliced(column, 1);
    }
  return { across, field: rows.map((_, row) => turned.map((column) => column[row] ?? 0)) };
}

function joinedCells({ xs, ys, rules }: Grid): (at: number) => number {
  const [columns, rows] = [xs.length - 1, ys.length - 1];
  const owner = Array.from({ length: columns * rows }, (_, at) => at);
  const ownerOf = (at: number): number => {
    let own = at;
    while (owner[own] !== own) own = owner[own] = owner[owner[own] ?? own] ?? own;
    return own;
  };
  const join = (one: number, other: number) => {
    const [a, b] = [ownerOf(one), ownerOf(other)];
    owner[Math.max(a, b)] = Math.min(a, b);
  };
  const middle = (all: readonly number[], at: number) => ((all[at] ?? 0) + (all[at + 1] ?? 0)) / 2;
  const upright = rules.filter((rule) => !isAcross(rule));
  const across = rules.filter(isAcross);
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const [x, y] = [middle(xs, column), middle(ys, row)];
      const [right, below] = [xs[column + 1] ?? 0, ys[row + 1] ?? 0];
      const at = row * columns + column;
      const hasRight = upright.some(
        ([left, top, , bottom]) => Math.abs(left - right) <= NEAR && top <= y && bottom >= y,
      );
      const hasBelow = across.some(
        ([left, top, end]) => Math.abs(top - below) <= NEAR && left <= x && end >= x,
      );
      if (!hasRight && column + 1 < columns) join(at, at + 1);
      if (!hasBelow && row + 1 < rows) join(at, at + columns);
    }
  return ownerOf;
}

/** Boxes of tables that stand in others are part of those. */
export const outermost = (tables: readonly GridTable[]): GridTable[] =>
  tables.filter(
    ({ box }, at) =>
      !tables.some(
        (other, nth) =>
          nth !== at &&
          other.box[0] <= box[0] &&
          other.box[1] <= box[1] &&
          other.box[2] >= box[2] &&
          other.box[3] >= box[3] &&
          (nth < at || widthOf(other.box) > widthOf(box)),
      ),
  );

export const clustersIn = (box: Box, clusters: readonly Cluster[]): Cluster[] =>
  clusters.filter((one) => holds(box, one));
