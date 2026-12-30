import type { Cluster } from '../clusters.ts';
import type { Part, Row } from '../lines.ts';
import { isInk } from './lines.ts';

/**
 * What the words of a table say about its rows and columns, where no line does: cells that stand below each
 * other with room between them all the way down, and figures, of which a cell has one.
 */
export interface Place {
  readonly clusters: Part;
  readonly left: number;
  readonly right: number;
  /** Figures, or a sign that says there are none. */
  readonly isFigure: boolean;
}
/** The places that stand on one line of text, from the left. */
export interface TextRow {
  readonly places: readonly Place[];
  readonly baseline: number;
  readonly top: number;
  readonly bottom: number;
  readonly size: number;
}

const NONE = /^(?:[-–—−.…*]{1,3}|n\.?\s?[ad]\.?|غ\s?\.?\s?م\s?\.?|\.?م\.?غ)$/iu;
/** A figure with its signs, and at most two letters or signs for a note: "1,204p", "(3.2)", "$ 12". */
const FIGURE =
  /^[($€£¥~<>≤≥±+\-−–%٪\s]*\p{Nd}[\p{Nd}.,٫٬\u201A:/\s%٪–-]*[)%٪]*[\p{L}*†‡§،,]{0,3}[)%٪]*$/u;

export const textOf = (clusters: Part): string => clusters.map(({ text }) => text).join('');
export const isFigure = (text: string): boolean => {
  const own = text.trim();
  return NONE.test(own) || FIGURE.test(own);
};

/** "57,000 57,050" are two cells, and "1 625" is one. */
const THOUSANDS = /^[-+−–(]?\p{Nd}{1,3}(?: \p{Nd}{3})+(?:[.,٫٬\u201A]\p{Nd}+)?[)%٪]*$/u;
function figuresIn(part: Part): Part[] {
  const text = textOf(part).trim();
  if (!text.includes(' ') || THOUSANDS.test(text)) return [part];
  const words: Cluster[][] = [[]];
  for (const one of part)
    if (isInk(one)) words.at(-1)?.push(one);
    else words.push([]);
  const all = words.filter(({ length }) => length > 0);
  return all.every((word) => /\p{Nd}/u.test(textOf(word)) && isFigure(textOf(word))) ? all : [part];
}

export function textRow(parts: Row): TextRow {
  const places = parts.flatMap(figuresIn).map((clusters): Place => ({
    clusters,
    left: Math.min(...clusters.map(({ left }) => left)),
    right: Math.max(...clusters.map(({ right }) => right)),
    isFigure: isFigure(textOf(clusters)),
  }));
  const all = parts.flat().filter(isInk);
  return {
    places,
    baseline: all[0]?.baseline ?? 0,
    top: Math.min(...all.map(({ top }) => top)),
    bottom: Math.max(...all.map(({ bottom }) => bottom)),
    size: Math.max(...all.map(({ size }) => size)),
  };
}

export type Range = readonly [from: number, to: number];

/** Shares of the size of the letters, and of the rows: one in so many may reach into the room. */
const ROOM = 0.5;
const REACHING = 0.04;

/** The room between two columns: from where to where hardly any row has a word. */
export function guttersIn(rows: readonly TextRow[]): Range[] {
  const size = medianOf(rows.map((row) => row.size)) ?? 10;
  const most = Math.floor(rows.length * REACHING);
  const ends = rows
    .flatMap(({ places }) =>
      places.flatMap(({ left, right }) => [
        { x: left, by: 1 },
        { x: right, by: -1 },
      ]),
    )
    .sort((a, b) => a.x - b.x || b.by - a.by);
  const found: Range[] = [];
  let [open, from] = [0, NaN];
  for (const [at, { x, by }] of ends.entries()) {
    const before = open;
    open += by;
    if (before > most && open <= most) from = x;
    else if (before <= most && open > most && at > 0 && x - from >= size * ROOM)
      found.push([from, x]);
  }
  return found;
}

export const medianOf = (all: readonly number[]): number | undefined =>
  all.toSorted((a, b) => a - b)[Math.floor((all.length - 1) / 2)];

const figuresOf = ({ places }: TextRow) => places.filter((place) => place.isFigure).length;
/** A line that is a row by itself: figures beside something else, and most of it but the names at its ends. */
export const isRow = (row: TextRow): boolean =>
  row.places.length >= 2 && figuresOf(row) >= Math.max(1, (row.places.length - 2) / 2);
/** Whether a line has figures at all. */
export const hasFigures = (row: TextRow): boolean => figuresOf(row) > 0;

/** Shares of the usual step from row to row: lines of one cell are nearer, or follow each other in words. */
export const NEAR = 0.85;
export const NEXT = 1.15;

/** How far the rows are apart that follow each other, or most of those with little between them. */
function stepBetween(lines: readonly TextRow[]): number | undefined {
  const rows = lines.flatMap((line, at) => (isRow(line) ? [{ at, y: line.baseline }] : []));
  const steps = rows.slice(1).map(({ at, y }, nth) => ({
    isNext: rows[nth]?.at === at - 1,
    step: y - (rows[nth]?.y ?? 0),
  }));
  const next = steps.filter(({ isNext }) => isNext).map(({ step }) => step);
  if (next.length > 0) return medianOf(next);
  return medianOf(lines.slice(1).map(({ baseline }, at) => baseline - (lines[at]?.baseline ?? 0)));
}

/**
 * Lines of text as rows of a table. Every line with figures is a row. One without them belongs to the row that
 * it is nearer to than rows are to each other, or whose sentence it goes on with. Otherwise it is a row by
 * itself, such as the name of a group.
 */
export function rowsOfText(
  lines: readonly TextRow[],
  isFull: (above: Place, below: Place) => boolean = () => false,
): TextRow[][] {
  const step = stepBetween(lines);
  if (step === undefined) return lines.map((line) => [line]);
  const joins = lines.map((line, at): boolean => {
    const before = lines[at - 1];
    if (before === undefined || (isRow(before) && isRow(line))) return false;
    const own = line.baseline - before.baseline;
    if (goesOn(before, line, isFull) && own <= step * NEXT) return true;
    if (own >= step * NEAR) return false;
    // A line between two rows goes to the nearer one.
    const next = lines[at + 1];
    const last = lines[at - 2];
    if (isRow(before) && next !== undefined && isRow(next))
      return own <= next.baseline - line.baseline;
    if (!isRow(line)) return true;
    // The name of a group stands above a name. The first line of a name stands above nothing.
    const isAbove = before.places.some((one) =>
      line.places.some(({ left, right }) => left < one.right && right > one.left),
    );
    return !isAbove && (last === undefined || own < before.baseline - last.baseline);
  });
  const out: TextRow[][] = [];
  for (const [at, line] of lines.entries()) {
    const last = out.at(-1);
    if (joins[at] !== true || last === undefined) out.push([line]);
    // Two rows are never one: the lines between them belong to the second, whose sentence they begin.
    else if (isRow(line) && last.some(isRow))
      out.push([...last.splice(last.findLastIndex(isRow) + 1), line]);
    else last.push(line);
  }
  return out;
}

/** A line that begins with a small letter under words that do not end: only Latin letters tell. */
export function goesOn(
  before: TextRow,
  line: TextRow,
  isFull: (above: Place, below: Place) => boolean = () => false,
): boolean {
  const [first] = line.places;
  const above = before.places.find(
    ({ left, right }) => first !== undefined && left < first.right && right > first.left,
  );
  if (first === undefined || above === undefined || first.isFigure || above.isFigure) return false;
  if (/[.:;…]$/u.test(textOf(above.clusters).trim())) return false;
  return /^[("“‘«]?\p{Ll}/u.test(textOf(first.clusters)) || isFull(above, first);
}
