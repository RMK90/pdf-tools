import type { Cluster } from '../clusters.ts';
import { bestCut, edges } from '../columns.ts';
import type { Box } from '../letter.ts';
import type { Row } from '../lines.ts';
import { isAcross, mergedPlaces } from './grids.ts';
import { labelOf } from './labels.ts';
import { cellOf, isInk, lineOf, widthOf, type Line } from './lines.ts';
import { around, boxOf, holds } from './parts.ts';
import { rowsOf } from './spaces.ts';

/**
 * Tables without a line around every cell. Nobody can say for sure where their cells are, so their rows
 * stay text, with a tab between two cells.
 */

type Span = readonly [left: number, right: number];

/** Three or more rows with cells that stand below each other. */
export function withTabs(lines: readonly Line[]): Line[] {
  const out: Line[] = [];
  const hasCells = (line: Line | undefined) =>
    line !== undefined &&
    line.hasTabs !== true &&
    line.cells.length > 1 &&
    !(line.cells.length === 2 && labelOf(line) !== undefined);
  for (let at = 0; at < lines.length;) {
    let to = at;
    // One line with a single cell may stand between: a name of a group, or a cell of two lines.
    while (hasCells(lines[to]) || (to > at && hasCells(lines[to + 1]) && lines[to] !== undefined))
      to++;
    const rows = lines.slice(at, to);
    const isTable =
      rows.filter(hasCells).length >= 3 &&
      columnsUnder(rows.map(({ cells }) => cells.map(({ box }): Span => [box[0], box[2]])))
        .length >= 2;
    to = Math.max(to, at + 1);
    out.push(...lines.slice(at, to).map((line) => (isTable ? { ...line, hasTabs: true } : line)));
    at = to;
  }
  return out;
}

/** The ranges that the cells of all rows fill, seen from above. A cell across several does not count. */
function columnsUnder(rows: readonly (readonly Span[])[]): Span[] {
  const most = Math.max(0, ...rows.map(({ length }) => length));
  const full = rows.filter(({ length }) => length >= Math.max(2, most * 0.7));
  const ranges: [number, number][] = [];
  for (const [left, right] of full.flat().sort((a, b) => a[0] - b[0])) {
    const last = ranges.at(-1);
    if (last !== undefined && left < last[1] + 1) last[1] = Math.max(last[1], right);
    else ranges.push([left, right]);
  }
  // Up to the next column, so that a cell that is wider than the others finds its place.
  return ranges.map(([left, right], at) => [
    at === 0 ? -Infinity : (left + (ranges[at - 1]?.[1] ?? left)) / 2,
    at === ranges.length - 1 ? Infinity : (right + (ranges[at + 1]?.[0] ?? right)) / 2,
  ]);
}

export interface Banded {
  readonly box: Box;
  readonly clusters: readonly Cluster[];
  /** The letters of each row, and of each cell in it, from the left. */
  readonly rows: readonly (readonly (readonly Cluster[])[])[];
  /** Where its columns and rows end, if there is a line below each row. */
  readonly places?: { readonly columns: readonly Span[]; readonly ys: readonly number[] };
}

/** A cell with more letters than this is a page with lines across it. */
const FRAME = 500;

/** More columns than any page has text in. */
const MANY = 5;
/** A page has no more lines of one width than this that are worth trying one with the other. */
const MOST = 40;

/**
 * Tables with lines between their rows only, or above and below them: from one line to another of the same
 * width, with columns of text between them.
 */
export function bandedTables(rules: readonly Box[], clusters: readonly Cluster[]): Banded[] {
  const across = joinedAcross(rules.filter(isAcross));
  const widths = new Map<string, Box[]>();
  for (const rule of across.filter((own) => widthOf(own) > 150)) {
    const key = `${String(Math.round(rule[0] / 5))} ${String(Math.round(rule[2] / 5))}`;
    widths.set(key, [...(widths.get(key) ?? []), rule]);
  }
  const taken = new Set<Cluster>();
  const found: Banded[] = [];
  for (const own of widths.values()) {
    const ys = mergedPlaces(own.map(([, top]) => top));
    if (ys.length < 2 || ys.length > MOST) continue;
    const [left, , right] = around(own);
    // The largest part between two lines that is one table.
    for (let from = 0; from < ys.length - 1; from++)
      for (let to = ys.length - 1; to > from; to--) {
        const box: Box = [left, ys[from] ?? 0, right, ys[to] ?? 0];
        const inside = clusters.filter((one) => holds(box, one) && !taken.has(one));
        if (isCutThrough(box, clusters)) continue;
        const table = inBands(box, ys.slice(from, to + 1), inside) ?? inLines(box, inside, across);
        if (table === undefined) continue;
        for (const one of table.clusters) taken.add(one);
        found.push(table);
        from = to - 1;
        break;
      }
  }
  return found;
}

/** Lines that go on where another ends are one. Many tables have a piece for each column. */
function joinedAcross(rules: readonly Box[]): Box[] {
  const GAP = 14;
  const out: Box[] = [];
  const sorted = rules.toSorted((a, b) => Math.round(a[1]) - Math.round(b[1]) || a[0] - b[0]);
  for (const rule of sorted) {
    const last = out.at(-1);
    if (last !== undefined && Math.abs(last[1] - rule[1]) < 1.5 && rule[0] < last[2] + GAP)
      out[out.length - 1] = around([last, rule]);
    else out.push(rule);
  }
  return out;
}

/** Whether text runs over the left or right end of these lines: then they are not those of a table. */
function isCutThrough([left, top, right, bottom]: Box, clusters: readonly Cluster[]): boolean {
  const beside = clusters.filter((one) => {
    const middle = (one.top + one.bottom) / 2;
    return middle > top && middle < bottom;
  });
  return rowsOf(beside).some((parts) =>
    parts.some((part) => {
      const [from, to] = edges(part);
      return (from < left - 3 && to > left + 3) || (from < right - 3 && to > right + 3);
    }),
  );
}

/** Four or more lines, and rows of several lines of text between them. */
function inBands(box: Box, ys: readonly number[], inside: readonly Cluster[]): Banded | undefined {
  if (ys.length < 4) return undefined;
  const bands = ys.slice(1).map((below, at) =>
    inside.filter(({ top, bottom }) => {
      const middle = (top + bottom) / 2;
      return middle > (ys[at] ?? 0) && middle <= below;
    }),
  );
  const read = bands.map((band): readonly Row[] => rowsOf(band));
  // A table with a line below every line of text is found by its text alone.
  const isTall = read.filter((rows) => rows.length > 1).length > read.length / 2;
  // Nor is one whose lines part the head from all the rest.
  const isWhole = read.some((rows) => rows.filter((parts) => parts.length > 2).length > 6);
  const columns = isTall && !isWhole ? columnsOf(read.flat()) : undefined;
  if (columns === undefined) return undefined;
  if (inside.length / (columns.length * bands.length) > FRAME) return undefined;
  const rows = bands.map((band) =>
    columns.map(([from, to]) =>
      band.filter(({ left, right }) => (left + right) / 2 > from && (left + right) / 2 <= to),
    ),
  );
  // What stands on the lines themselves is in no band.
  return { box, clusters: bands.flat(), rows, places: { columns, ys } };
}

/** A line above and one below, with one or more between, as in most journals. A row is a line of text. */
function inLines(box: Box, inside: readonly Cluster[], across: readonly Box[]): Banded | undefined {
  const [left, top, right, bottom] = box;
  const hasInner = across.some(
    (rule) =>
      rule[1] > top + 3 && rule[1] < bottom - 3 && rule[0] > left - 3 && rule[2] < right + 3,
  );
  if (!hasInner) return undefined;
  const read = rowsOf(inside);
  const cells = read.filter((parts) => parts.length > 1).length;
  const columns = columnsOf(read);
  if (cells < 3 || cells < read.length * 0.6 || columns === undefined) return undefined;
  // Columns of text between two lines, such as those of a header and a footer.
  if (columns.length < MANY && bestCut(read, false) !== undefined) return undefined;
  return { box, clusters: inside, rows: read };
}

function columnsOf(rows: readonly Row[]): Span[] | undefined {
  const spans = rows.map((parts) => parts.map((part): Span => edges(part)));
  const columns = columnsUnder(spans.filter(({ length }) => length > 1));
  if (columns.length < 2) return undefined;
  // Text that runs from one column into the next was never in cells.
  const all = spans.flat();
  const crossing = all.filter(([left, right]) =>
    columns.some(([, to]) => left < to - 3 && right > to + 3),
  );
  return crossing.length > all.length * 0.2 ? undefined : columns;
}

/** Cells of several lines as one row of text. The cells come in the order in which they are read. */
export function rowOf(cells: readonly (readonly Line[])[], isRtl: boolean): Line | undefined {
  const texts = cells.flatMap((lines) => {
    const letters = lines.flatMap((line) =>
      line.cells.flatMap(({ letters: own }) => {
        const last = own.at(-1);
        return last === undefined ? [] : [...own, { ...last, text: ' ' }];
      }),
    );
    return letters.some(isInk) ? [letters.slice(0, -1)] : [];
  });
  if (texts.length === 0) return undefined;
  return {
    ...lineOf(texts.map(cellOf), isRtl),
    box: around(texts.flat().map(boxOf)),
    hasTabs: true,
  };
}
