import type { Cluster } from './clusters.ts';
import { kindOf } from './script.ts';

/** Letters without a wide gap between them, from left to right: a cell, or a line of a column. */
export type Part = readonly Cluster[];
export type Row = readonly Part[];

/** Shares of the size of the letters. */
const SAME_LINE = 0.35;
const SAME_PLACE = 0.1;
const SPACE = 0.12;
const WIDE_GAP = 1.1;

/**
 * Letters this many times as large as others are never in one line with them: they stand behind the
 * text or beside it, as decoration. Counted on 56 public files (docs/tools/pdf-to-text.md).
 */
const DECORATION = 6;
/** In points. The size of a letter that nobody can see, as in words for an index, says nothing. */
const SEEN = 1;

/** How far apart the baselines of two letters of one line can be. */
function reach(one: number, other: number): number {
  const [smaller, larger] = [Math.min(one, other), Math.max(one, other)];
  return smaller >= SEEN && larger > smaller * DECORATION ? 0 : larger * SAME_LINE;
}

export function rowsOf(clusters: readonly Cluster[]): Row[] {
  const lines: { readonly baseline: number; readonly size: number; readonly items: Cluster[] }[] =
    [];
  for (const cluster of clusters) {
    const line = lines.findLast(
      ({ baseline, size }) => Math.abs(baseline - cluster.baseline) < reach(size, cluster.size),
    );
    if (line === undefined) {
      lines.push({ baseline: cluster.baseline, size: cluster.size, items: [cluster] });
    } else line.items.push(cluster);
  }
  return lines
    .sort((one, other) => one.baseline - other.baseline)
    .map(({ items }) => partsOf(items.sort((a, b) => a.left + a.right - b.left - b.right)))
    .filter((parts) => parts.length > 0);
}

function partsOf(line: readonly Cluster[]): Row {
  const parts: Cluster[][] = [];
  let last: Cluster | undefined;
  let right = -Infinity;
  for (const cluster of line) {
    if (cluster.text.trim() === '') continue;
    // Some programs draw a letter twice, a little apart, to make it look bold.
    if (last?.text === cluster.text && cluster.left - last.left < cluster.size * SAME_PLACE)
      continue;
    const gap = cluster.left - right;
    if (gap > cluster.size * WIDE_GAP) parts.push([]);
    else if (gap > cluster.size * SPACE) {
      parts.at(-1)?.push({ ...cluster, text: ' ', left: right, right: cluster.left });
    }
    parts.at(-1)?.push(cluster);
    right = Math.max(right, cluster.right);
    last = cluster;
  }
  return parts;
}

function lettersIn(part: Part) {
  const kinds = part.map(({ text }) => kindOf(text));
  return {
    rtl: kinds.filter((kind) => kind === 'rtl').length,
    ltr: kinds.filter((kind) => kind === 'ltr').length,
  };
}

/** Whether more letters of these run from the right. */
export function isMostlyRtl(rows: readonly Row[]): boolean {
  const { rtl, ltr } = lettersIn(rows.flat(2));
  return rtl > ltr;
}

/**
 * A line that has both directions goes with the page, unless nearly all of it is the other. On a page in
 * Arabic, one that begins at the right with Arabic is Arabic too: a label with an address after it. So is one
 * that is mostly Arabic with Arabic at both ends, whatever the page is in.
 */
export function isRtlLine(part: Part, isRtlPage: boolean): boolean {
  const { rtl, ltr } = lettersIn(part);
  const isLetter = ({ text }: Cluster) => ['rtl', 'ltr'].includes(kindOf(text));
  const [leftmost, rightmost] = [part.find(isLetter), part.findLast(isLetter)].map(
    (cluster) => cluster !== undefined && kindOf(cluster.text) === 'rtl',
  );
  if (rightmost && (isRtlPage || (leftmost && rtl > ltr))) return true;
  return rtl + ltr === 0 ? isRtlPage : rtl / (rtl + ltr) > (isRtlPage ? 0.25 : 0.85);
}

const edges = (part: Part) => [part[0]?.left ?? 0, part.at(-1)?.right ?? 0] as const;

export interface Columns {
  readonly left: readonly Row[];
  readonly right: readonly Row[];
  /** How many rows belong to them. */
  readonly count: number;
}

/**
 * Columns that begin with the first of these rows: a gap that no line crosses, with lines on both
 * sides that fill their width. The cells of a table are short, and have different widths.
 */
export function columnsFrom(rows: readonly Row[]): Columns | undefined {
  // The lines of columns seldom stand at the same height, so the gap is looked for further down too.
  const known = rows.slice(0, 4).find((parts) => parts.length > 1);
  if (known === undefined) return undefined;
  for (let gap = 0; gap + 1 < known.length; gap++) {
    const middle = (edges(known[gap] ?? [])[1] + edges(known[gap + 1] ?? [])[0]) / 2;
    const end = rows.findIndex((parts) =>
      parts.some((part) => edges(part)[0] < middle && edges(part)[1] > middle),
    );
    const block = end < 0 ? rows : rows.slice(0, end);
    const side = (isLeft: boolean) =>
      block
        .map((parts) => parts.filter((part) => edges(part)[0] < middle === isLeft))
        .filter((parts) => parts.length > 0);
    const [left, right] = [side(true), side(false)];
    if (fillsItsWidth(left) && fillsItsWidth(right)) return { left, right, count: block.length };
  }
  return undefined;
}

function fillsItsWidth(rows: readonly Row[]): boolean {
  if (rows.length < 3) return false;
  const all = rows.map((parts) => parts.map(edges));
  let [from, to] = [Infinity, -Infinity];
  for (const [left, right] of all.flat()) [from, to] = [Math.min(from, left), Math.max(to, right)];
  // Only the text counts, not the room between cells.
  const filled = all.filter(
    (parts) => parts.reduce((sum, [left, right]) => sum + right - left, 0) > (to - from) * 0.75,
  );
  return to - from > 120 && filled.length >= rows.length / 2;
}
