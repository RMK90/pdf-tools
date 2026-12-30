import { rowsOf, type Row } from '../lines.ts';
import { blockOf, type LooseBlock } from './blocks.ts';
import type { Box } from '../letter.ts';
import type { Edges, TextDraft } from './drafts.ts';
import { isInk, type Line } from './lines.ts';
import type { Region } from './page.ts';
import { around, boxOf } from './parts.ts';

/**
 * Only with the layout: the last line of a text over the whole width can be so short that it seems to be the
 * first of a column. It stands above all lines of the other columns, right below the text and in line with it.
 */
export function withLastLines(regions: readonly Region[]): Region[] {
  const out = [...regions];
  for (const [at, region] of out.entries()) {
    const above = out[at - 1];
    if (above?.count !== 1 || region.count < 2) continue;
    const boxIn = (row: Row | undefined) => {
      const letters = (row ?? []).flat().filter(isInk);
      return letters.length === 0 || letters[0] === undefined
        ? undefined
        : { box: around(letters.map(boxOf)), baseline: letters[0].baseline, size: letters[0].size };
    };
    const text = above.columns.flat();
    const [before, last] = [boxIn(text.at(-2)), boxIn(text.at(-1))];
    const firsts = region.columns.map((rows) => boxIn(rows[0])?.baseline ?? Infinity);
    const own = firsts.indexOf(Math.min(...firsts));
    const line = boxIn(region.columns[own]?.[0]);
    const next = Math.min(
      ...firsts.filter((_, nth) => nth !== own),
      boxIn(region.columns[own]?.[1])?.baseline ?? Infinity,
    );
    if (before === undefined || last === undefined || line === undefined) continue;
    const step = last.baseline - before.baseline;
    const isLast =
      line.size === last.size &&
      Math.abs(line.baseline - last.baseline - step) < 1 &&
      next - line.baseline > step * 1.3 &&
      (Math.abs(line.box[0] - last.box[0]) < 2 || Math.abs(line.box[2] - last.box[2]) < 2);
    if (!isLast) continue;
    out[at - 1] = { count: 1, columns: [[...text, ...(region.columns[own]?.slice(0, 1) ?? [])]] };
    out[at] = {
      ...region,
      columns: region.columns.map((rows, nth) => (nth === own ? rows.slice(1) : rows)),
    };
  }
  return out;
}

/**
 * A large heading in one column can draw two lines of the next onto its own. Once the columns are known, each
 * finds its lines among its own letters alone. What stands in for a table or a picture has no size.
 */
export function linedAgain(regions: readonly Region[]): Region[] {
  return regions.map((region) => {
    if (region.count < 2) return region;
    const columns = region.columns.map((rows) => {
      const isObject = (row: Row) => row[0]?.[0]?.size === 0;
      const text = rowsOf(rows.filter((row) => !isObject(row)).flat(2));
      const at = (row: Row) => row[0]?.[0]?.baseline ?? 0;
      return [...text, ...rows.filter(isObject)].sort((a, b) => at(a) - at(b));
    });
    return { ...region, columns };
  });
}

/** With the layout, a text that goes on in the next column is parted there, as at the end of a page. */
export function blocksOfColumns(draft: TextDraft): LooseBlock[] {
  const parts = partedAtTops(draft.lines);
  return parts.flatMap((lines, at): LooseBlock[] => {
    const { kind, isFull, edges } = draft;
    const block = blockOf(
      at === 0
        ? { ...draft, lines }
        : { kind, isFull, lines, says: 'paragraph', ...(edges === undefined ? {} : { edges }) },
    );
    if (block === undefined) return [];
    // What stands far below is another text. Only one that goes up again goes on.
    const isNext = at > 0 && (lines[0]?.baseline ?? 0) < (parts[at - 1]?.at(-1)?.baseline ?? 0);
    return [isNext && block.kind === 'paragraph' ? { ...block, continues: true } : block];
  });
}

/** Tags can put the foot of a page to the end of a text far above it: so many times as far as its lines. */
const FAR = 4;
/** Less far, but so many letters outside of its column. */
const LOW = 2;
const OUTSIDE = 8;

/** The lines of a text in pieces that go down the page only, and leave no large part of it out. */
export function partedAtTops(lines: readonly Line[]): Line[][] {
  const parts: Line[][] = [];
  for (const [at, line] of lines.entries()) {
    const last = lines[at - 1];
    if (last === undefined || isApart(line, last, parts.at(-1) ?? [])) parts.push([line]);
    else parts.at(-1)?.push(line);
  }
  return parts;
}

function isApart(line: Line, last: Line, part: readonly Line[]): boolean {
  const step = line.baseline - last.baseline;
  const size = Math.max(last.size, line.size);
  const beginOf = ({ box, isRtl }: Line) => (isRtl ? -box[2] : box[0]);
  const out = Math.min(...part.map(beginOf)) - beginOf(line);
  return step < -1 || step > size * FAR || (step > size * LOW && out > size * OUTSIDE);
}

/** In points: lines that begin at one place, and how little two columns may share. */
const BEGIN = 2;
const SHARED = 1;

/** The columns of a region, in the order in which they are read, and none of them over another. */
export function placedApart(columns: readonly Box[], lines: readonly Box[]): readonly Box[] {
  const isOver = columns.some((one, at) =>
    columns.some(
      (other, more) => more > at && one[0] < other[2] - SHARED && other[0] < one[2] - SHARED,
    ),
  );
  if (!isOver) return columns;
  const isRtl = (columns[0]?.[0] ?? 0) > (columns.at(-1)?.[0] ?? 0);
  const apart = columnsApart(lines, columns.length, isRtl);
  return apart.length > 0 ? apart : columns;
}

/**
 * Columns by where most of their lines begin and end, at most so many. A heading or a table can run over two of
 * them, and can look like one more.
 */
export function columnsApart(lines: readonly Box[], count: number, isRtl: boolean): Box[] {
  // From the side at which a line begins, so that both directions are one.
  const all = lines.map(([left, , right]): Edges => (isRtl ? [-right, -left] : [left, right]));
  const found: Edges[] = [];
  let rest: readonly Edges[] = all;
  while (found.length < count) {
    const same = mostAlike(rest, 0);
    if (same.length < 2) break;
    const start = Math.min(...same.map((one) => one[0]));
    const next = Math.min(...found.map((one) => one[0]).filter((one) => one > start));
    const own = same.filter(([, end]) => end < next);
    const alike = mostAlike(own, 1);
    // Stretched lines end at one place. Of others one in ten may reach further out.
    const isEven = alike.length > own.length * 0.3;
    const ends = (isEven ? alike : own).map(([, end]) => end).toSorted((a, b) => b - a);
    const end = ends[isEven ? 0 : Math.floor(ends.length / 10)];
    if (end === undefined) break;
    found.push([start, end]);
    rest = rest.filter((one) => found.every((other) => one[0] > other[1] || one[1] < other[0]));
  }
  found.sort((a, b) => a[0] - b[0]);
  // A table in a column has cells that begin further in, and reach further out than its lines.
  const whole = found.map(([start, end], at): Edges => {
    const next = found[at + 1]?.[0] ?? Infinity;
    const inside = all.filter((one) => one[0] > start - BEGIN && one[1] < next);
    const ends = inside.map((one) => one[1]).toSorted((a, b) => b - a);
    return [start, Math.max(end, ends[Math.floor(ends.length / 10)] ?? end)];
  });
  const [, top, , bottom] = around(lines);
  return whole.map(([start, end]) =>
    isRtl ? [-end, top, -start, bottom] : [start, top, end, bottom],
  );
}

/** Those of which most begin at one place, or end there. */
function mostAlike(lines: readonly Edges[], side: 0 | 1): readonly Edges[] {
  let most: readonly Edges[] = [];
  for (const line of lines) {
    const own = lines.filter((other) => Math.abs(other[side] - line[side]) < BEGIN);
    if (own.length > most.length) most = own;
  }
  return most;
}
