import type { Part, Row } from './lines.ts';
import { kindOf } from './script.ts';

/** In points. */
const LEAST_WIDTH = 85;
const HALF_STRIP = 2;
const STEP = 2;
const LEAST_ROWS = 3;
/** Counted on 56 public files (docs/tools/pdf-to-text.md). How much of its width a column fills, */
const FILL = 0.45;
/** the share of its lines that end only because the next word had no room, */
const GOES_ON = 0.25;
/** the share of the lines of the shorter side that may have another beside them without that, */
const BESIDE = 0.8;
/** and that one line of so many may be parted again. */
const PARTED = 3;
/** Shares of the size of the letters: the next line of a paragraph, and what stands apart from all text. */
const NEXT_LINE = 1.9;
const APART = 2.5;
/** In letters, as "| 12 |". */
const SHORT = 8;
/** Eight columns side by side, since each search parts them in two. */
const DEPTH = 2;

/** Rows that stand in two columns, and the place between them. */
export interface Cut {
  readonly from: number;
  /** The first row that does not belong to the columns any more. */
  readonly to: number;
  readonly x: number;
}

type Span = readonly [left: number, right: number];
type Sides = readonly [left: readonly Row[], right: readonly Row[]];

export const edges = (part: Part): Span => [part[0]?.left ?? 0, part.at(-1)?.right ?? 0];

/** What stands on each side of the place between two columns. */
export function sidesOf(rows: readonly Row[], { from, to, x }: Cut): Sides {
  const side = (isLeft: boolean) =>
    rows
      .slice(from, to)
      .map((parts) => parts.filter((part) => edges(part)[0] < x === isLeft))
      .filter((parts) => parts.length > 0);
  return [side(true), side(false)];
}

/**
 * The upright strip without letters that the most text stands beside. Every place across the page is
 * tried, since the room beside a short heading, or at the end of a paragraph, says nothing about where the
 * next column begins. More than two columns are found by looking again on both sides.
 */
export function bestCut(rows: readonly Row[], isRtl: boolean, depth = DEPTH): Cut | undefined {
  return stripsIn(rows).find((cut) => {
    const sides = sidesOf(rows, cut);
    if (!sides.every((side) => isColumn(side, isRtl, depth))) return false;
    // Where every line has one beside it, these could be the cells of a table.
    const [least, most] = sides.map(({ length }) => length).sort((a, b) => a - b) as [
      number,
      number,
    ];
    const beside = least + most - (cut.to - cut.from);
    return beside < least * BESIDE || sides.every((side) => isText(side, isRtl));
  });
}

/** Every strip that has lines on both sides, those beside the most letters first. */
function stripsIn(rows: readonly Row[]): Cut[] {
  const spans = rows.map((parts) => parts.map(edges));
  const [top, bottom] = withoutEdges(rows);
  const all = spans.flat();
  const [left, right] = [Math.min(...all.map(([a]) => a)), Math.max(...all.map(([, b]) => b))];
  const letters = rows.map((parts) => parts.reduce((sum, { length }) => sum + length, 0));
  const found = new Map<
    string,
    { readonly cut: Cut; readonly xs: number[]; readonly weight: number }
  >();
  for (let x = left + LEAST_WIDTH; x <= right - LEAST_WIDTH; x += STEP) {
    let [from, count, weight] = [top, 0, 0];
    for (let at = top; at <= bottom; at++) {
      const own = at < bottom ? spans[at] : undefined;
      if (own !== undefined && !own.some(([a, b]) => a < x + HALF_STRIP && b > x - HALF_STRIP)) {
        count += own.filter(([a]) => a < x).length;
        weight += letters[at] ?? 0;
        continue;
      }
      // The same lines on the same sides are the same strip.
      const key = `${String(from)} ${String(at)} ${String(count)}`;
      const same = found.get(key);
      if (same !== undefined) same.xs.push(x);
      else if (at - from >= LEAST_ROWS && count >= LEAST_ROWS)
        found.set(key, { cut: { from, to: at, x }, xs: [x], weight });
      [from, count, weight] = [at + 1, 0, 0];
    }
  }
  return [...found.values()]
    .sort((one, other) => other.weight - one.weight)
    .map(({ cut, xs }) => ({ ...cut, x: xs[Math.floor(xs.length / 2)] ?? cut.x }));
}

/**
 * The number of a page, and what stands above or below all pages, belong to no column. More room parts
 * them from the text than any two lines of it, or they are as short as "| 12 |".
 */
function withoutEdges(rows: readonly Row[]): readonly [from: number, to: number] {
  const steps = rows.slice(1).map((row, at) => baselineOf(row) - baselineOf(rows[at] ?? []));
  const most = Math.max(...steps.slice(1, -1));
  const isApart = (step = 0, row: Row = []) =>
    step > sizeOf(row) * NEXT_LINE &&
    (row.flat().length <= SHORT || (step > sizeOf(row) * APART && step > most * 1.1));
  return [
    isApart(steps[0], rows[0]) ? 1 : 0,
    rows.length - (isApart(steps.at(-1), rows.at(-1)) ? 1 : 0),
  ];
}

/** Whether these lines fill their width as text does. The cells of a table are short, or only figures. */
function isColumn(side: readonly Row[], isRtl: boolean, depth: number): boolean {
  if (side.length < LEAST_ROWS) return false;
  const all = side.flat().map(edges);
  const width = Math.max(...all.map(([, b]) => b)) - Math.min(...all.map(([a]) => a));
  if (width <= LEAST_WIDTH) return false;
  if (side.filter(isFigures).length * 2 > side.length) return false;
  const filled = all.reduce((sum, [a, b]) => sum + b - a, 0);
  if (filled < width * side.length * FILL) return false;
  // Rows of several cells are a table, unless they are columns again.
  const isParted = side.filter((parts) => parts.length > 1).length * PARTED > side.length;
  return !isParted || (depth > 0 && bestCut(side, isRtl, depth - 1) !== undefined);
}

function isText(side: readonly Row[], isRtl: boolean): boolean {
  const lines = goingOn(side, isRtl);
  return lines >= 2 && lines >= side.length * GOES_ON;
}

/** Lines that end only because the first word of the next one had no room. Cells end where they like. */
function goingOn(side: readonly Row[], isRtl: boolean): number {
  const lines = side.map((parts) => {
    const all = parts.map(edges);
    return [Math.min(...all.map(([a]) => a)), Math.max(...all.map(([, b]) => b))] as const;
  });
  const [left, right] = [Math.min(...lines.map(([a]) => a)), Math.max(...lines.map(([, b]) => b))];
  return side.slice(1).filter((next, at) => {
    const [from, to] = lines[at] ?? [0, 0];
    const room = isRtl ? from - left : right - to;
    // Under a cell there is often more room, up to the next one.
    const [step, size] = [baselineOf(next) - baselineOf(side[at] ?? []), sizeOf(next)];
    return room < firstWord(next, isRtl) && step < size * NEXT_LINE;
  }).length;
}

const baselineOf = (parts: Row) => parts[0]?.[0]?.baseline ?? 0;
const sizeOf = (parts: Row) => parts[0]?.[0]?.size ?? 0;

/** The width of the first word of a line, with the space before it. */
function firstWord(parts: Row, isRtl: boolean): number {
  const line = parts.flat();
  const space = (line[0]?.size ?? 0) * 0.25;
  const letters = isRtl ? line.toReversed() : line;
  const end = letters.findIndex(({ text }) => text === ' ');
  const word = end < 0 ? letters : letters.slice(0, end);
  return (
    Math.abs(
      (word.at(-1)?.[isRtl ? 'left' : 'right'] ?? 0) - (word[0]?.[isRtl ? 'right' : 'left'] ?? 0),
    ) + space
  );
}

function isFigures(parts: Row): boolean {
  const kinds = parts.flat().map(({ text }) => kindOf(text));
  const letters = kinds.filter((kind) => kind === 'ltr' || kind === 'rtl').length;
  return kinds.filter((kind) => kind === 'number').length > letters;
}
