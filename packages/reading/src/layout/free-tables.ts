import type { Box } from '../letter.ts';
import type { Row } from '../lines.ts';
import {
  goesOn,
  guttersIn,
  isFigure,
  isRow,
  medianOf,
  NEAR,
  NEXT,
  rowsOfText,
  textOf,
  textRow,
  type Place,
  type Range,
  type TextRow,
} from './figures.ts';
import { isAcross as isLineAcross, type GridCell, type GridTable } from './grids.ts';

/**
 * Tables that no line and no tag shows: three rows or more of figures, with room between their columns all the
 * way down. In doubt there is none, since a table that is none is worse than text with tabs.
 */
export interface FreeTable {
  /** The rows that it takes, from one up to another. */
  readonly from: number;
  readonly to: number;
  readonly table: GridTable;
}

/** Rows before anyone believes a table, and lines between two of them that are none. */
const LEAST = 3;
const MOST_BETWEEN = 8;
/** In letters. A longer line across the table is a sentence. */
const SENTENCE = 70;
const LONG_CELL = 80;
/** Shares of the rows, of the cells of a column, and of all rows that look like some of a table. */
const CLASHES = 0.1;
const MOST_OF = 0.6;
const FILLED = 0.5;
/** Shares of the size of the letters: how far apart two lines of one table are, and the ends of its cells. */
const APART = 6;
/** How many times the usual step two tables are apart. */
const PARTED = 1.4;
const ALIGNED = 0.6;
const BESIDE = 0.8;

/** Lines that are drawn across the page tell where the head of a table ends, and the table itself. */
export function freeTables(
  rows: readonly Row[],
  isRtl: boolean,
  rules: readonly Box[] = [],
): FreeTable[] {
  // What stands in for a picture or a table has no size, and ends every table.
  const single = rows.map((row, at) => ({
    line: row.flat().some(({ size }) => size > 0) ? textRow(row) : undefined,
    from: at,
    to: at + 1,
  }));
  const read = withNames(single);
  const lines = read.map(({ line }) => line);
  return tablesOf(lines, { isRtl, rules: rules.filter(isLineAcross) }).map(
    ({ from, to, table }) => ({
      from: read[from]?.from ?? 0,
      to: read[to - 1]?.to ?? 0,
      table,
    }),
  );
}

interface ReadLine {
  readonly line: TextRow | undefined;
  readonly from: number;
  readonly to: number;
}
/** Names and figures of other fonts can stand at other heights, side by side all the same. */
function withNames(read: readonly ReadLine[]): ReadLine[] {
  const out: ReadLine[] = [];
  for (const one of read) {
    const last = out.at(-1);
    const [above, below] = [last?.line, one.line];
    if (last === undefined || above === undefined || below === undefined) {
      out.push(one);
      continue;
    }
    const isBeside =
      last.to - last.from === 1 &&
      isRow(above) !== isRow(below) &&
      below.baseline - above.baseline < Math.min(above.size, below.size) * BESIDE &&
      below.places.every(({ left, right }) =>
        above.places.every((place) => right < place.left || left > place.right),
      );
    if (isBeside) out[out.length - 1] = { line: beside(above, below), from: last.from, to: one.to };
    else out.push(one);
  }
  return out;
}
function beside(one: TextRow, other: TextRow): TextRow {
  const figures = isRow(one) ? one : other;
  return {
    ...figures,
    places: [...one.places, ...other.places].sort((a, b) => a.left - b.left),
    top: Math.min(one.top, other.top),
    bottom: Math.max(one.bottom, other.bottom),
  };
}

/** What is the same for every table of a page. */
interface Around {
  readonly isRtl: boolean;
  readonly rules: readonly Box[];
}

function tablesOf(lines: readonly (TextRow | undefined)[], page: Around): FreeTable[] {
  const out: FreeTable[] = [];
  for (let at = 0; at < lines.length; at++) {
    const first = lines[at];
    if (first === undefined || !isRow(first)) continue;
    const to = endOfRun(lines, at);
    const free = out.at(-1)?.to ?? 0;
    out.push(...tablesIn(lines, at, to, free, page));
    at = Math.max(to, out.at(-1)?.to ?? 0) - 1;
  }
  return out;
}

function endOfRun(lines: readonly (TextRow | undefined)[], from: number): number {
  let end = from + 1;
  for (let at = from + 1; at < lines.length && at - end < MOST_BETWEEN; at++) {
    const [line, before] = [lines[at], lines[at - 1]];
    if (line === undefined || before === undefined || isSentence(line)) break;
    if (line.baseline - before.baseline > Math.max(line.size, before.size) * APART) break;
    if (isRow(line)) end = at + 1;
  }
  return end;
}
const isSentence = ({ places }: TextRow) =>
  places.length === 1 && textOf(places[0]?.clusters ?? []).length > SENTENCE;

/** Tables below each other have other columns: then they are parted where the most room is. */
function tablesIn(
  lines: readonly (TextRow | undefined)[],
  from: number,
  to: number,
  free: number,
  page: Around,
): FreeTable[] {
  const countRows = (some: readonly (TextRow | undefined)[]) =>
    some.filter((line) => line !== undefined && isRow(line)).length;
  const search = (first: number, end: number, least: number): FreeTable[] => {
    if (countRows(lines.slice(first, end)) < LEAST) return [];
    // Contents can hold a few lines that would pass for a table alone.
    if (areContents(lines.slice(first, end), page.isRtl)) return [];
    const whole = tableAt(lines, first, end, least, page);
    if (whole !== undefined) return [whole];
    let [cut, most] = [0, 0];
    const step = stepOf(lines.slice(first, end).filter((line) => line !== undefined));
    for (let at = first + 1; at < end; at++) {
      const [line, before] = [lines[at], lines[at - 1]];
      if (line === undefined || before === undefined) continue;
      const room = line.baseline - before.baseline;
      // Between two tables is more room than between two rows, or a line that is none.
      const isBetween = room > step * PARTED || !isRow(line) || !isRow(before);
      if (isBetween && room > most + 0.5) [cut, most] = [at, room];
    }
    if (cut === 0) return [];
    const above = search(first, cut, least);
    return [...above, ...search(cut, end, above.at(-1)?.to ?? least)];
  };
  const found = search(from, to, free);
  // A few rows that fit, among others that do not, are chance.
  const taken = found.reduce((sum, own) => sum + countRows(lines.slice(own.from, own.to)), 0);
  return taken < countRows(lines.slice(from, to)) * MOST_OF ? [] : found;
}

/** Arabic digits as those that a pattern knows. */
const withDigits = (text: string) =>
  text.replace(/[\u0660-\u0669\u06F0-\u06F9]/gu, (digit) =>
    String((digit.codePointAt(0) ?? 0) & 0xf),
  );

interface Columns {
  /** From the left: where each begins and ends, up to the middle of the room beside it. */
  readonly ranges: readonly Range[];
  /** What its cells fill. */
  readonly filled: readonly Range[];
  /** The one with the names of the rows. */
  readonly first: number;
}

function tableAt(
  lines: readonly (TextRow | undefined)[],
  from: number,
  to: number,
  free: number,
  page: Around,
): FreeTable | undefined {
  const own = lines.slice(from, to).filter((line) => line !== undefined);
  const columns = columnsOf(own.filter(isRow), page.isRtl);
  if (columns === undefined) return undefined;
  const step = stepOf(own);
  // A title below one or two rows says that these are none, such as the name and the number of the page.
  const title = own.findIndex(
    (line) => !isRow(line) && line.places.some((place) => isAcross(place, columns)),
  );
  const before = own.slice(0, Math.max(0, title)).filter(isRow);
  if (before.length > 0 && before.length < LEAST && !before.every(isOfYears)) {
    const next = own.findIndex((line, at) => at > title && isRow(line));
    return next < 0 ? undefined : tableAt(lines, from + next, to, from + title + 1, page);
  }
  // The first name can have lines above the one with the figures.
  const isFull = fullIn(columns);
  let start = from;
  for (let above = lines[start - 1]; start > free; above = lines[start - 1]) {
    const below = lines[start];
    const [place, ...more] = above?.places ?? [];
    if (above === undefined || below === undefined || place === undefined || more.length > 0) break;
    if (columnsAt(place, columns).join() !== String(columns.first)) break;
    if (!goesOn(above, below, isFull) || below.baseline - above.baseline > step * NEXT) break;
    start--;
  }
  const heads = headAbove(lines, start, free, columns, step);
  let end = to;
  const last = () => lines[end - 1] as TextRow;
  for (let next = lines[end]; next !== undefined && end - to < LEAST; next = lines[end]) {
    const [place, ...more] = next.places;
    if (place === undefined || more.length > 0 || isRow(next)) break;
    if (columnsAt(place, columns).join() !== String(columns.first)) break;
    const gap = next.baseline - last().baseline;
    if (gap > step * NEAR && !(goesOn(last(), next, isFull) && gap <= step * NEXT)) break;
    end++;
  }
  const drawn = linesAcross(columns, page.rules);
  end = endAtLine(lines, end, columns, step, drawn);
  const all = lines.slice(start - heads, end).filter((line) => line !== undefined);
  const named = headAtLine(all, heads, columns, drawn);
  return { from: start - heads, to: end, table: gridOf(all, columns, named, named < heads, drawn) };
}

/** The heights at which a line, or pieces of one, go over nearly all columns. */
function linesAcross({ filled, ranges }: Columns, rules: readonly Box[]): number[] {
  const [left, right] = [ranges[0]?.[0] ?? 0, ranges.at(-1)?.[1] ?? 0];
  const middles = filled.map(([from, to]) => (from + to) / 2);
  const heights = [...new Set(rules.map(([, top]) => Math.round(top)))];
  return heights.filter((y) => {
    const own = rules.filter(([, top]) => Math.abs(top - y) <= 1.5);
    // A line of the page around the table is no line of it.
    const isWider = own.some((rule) => rule[2] - rule[0] > (right - left) * WIDER);
    return !isWider && middles.every((x) => own.some((rule) => rule[0] <= x && rule[2] >= x));
  });
}
const WIDER = 2;
const isBetween = (y: number, above: TextRow, below: TextRow) =>
  y > above.baseline - above.size * 0.2 && y < below.baseline - below.size * 0.4;

/** The last lines of the last row, down to the line that ends the table. */
function endAtLine(
  lines: readonly (TextRow | undefined)[],
  end: number,
  columns: Columns,
  step: number,
  drawn: readonly number[],
): number {
  let last = lines[end - 1];
  for (let at = end; last !== undefined && at <= end + LEAST; at++) {
    const [above, next] = [last, lines[at]];
    const isLast = drawn.some((y) =>
      next === undefined
        ? y > above.baseline && y < above.baseline + step * 2
        : isBetween(y, above, next),
    );
    if (isLast) return at;
    if (next === undefined) return end;
    const isNear = next.baseline - above.baseline <= step * NEXT;
    // Text below a table begins where the table does.
    const isInside = next.places.every((place) => {
      const own = columnsAt(place, columns);
      return own.length === 1 && !own.includes(columns.first);
    });
    if (!isNear || !isInside) return end;
    last = next;
  }
  return end;
}

/**
 * How many of the lines above the first row with figures name its columns. A row without figures, below a line
 * under names that stand over all columns, is none of them.
 */
function headAtLine(
  lines: readonly TextRow[],
  heads: number,
  columns: Columns,
  drawn: readonly number[],
): number {
  const isFull = (line: TextRow | undefined) => {
    const own = new Set(line?.places.flatMap((place) => columnsUnder(place, columns)));
    return own.has(columns.first) && own.size === columns.ranges.length;
  };
  for (let at = heads - 1; at > 0; at--) {
    const [above, below] = [lines[at - 1], lines[at]];
    if (above === undefined || below === undefined) break;
    if (!drawn.some((y) => isBetween(y, above, below))) continue;
    return isFull(above) && lines.slice(at, heads).every(isFull) ? at : heads;
  }
  return heads;
}

const stepOf = (lines: readonly TextRow[]): number =>
  medianOf(lines.slice(1).map(({ baseline }, at) => baseline - (lines[at]?.baseline ?? 0))) ?? 0;

/** Undefined if the rows do not say the same columns, or if these are none of a table. */
function columnsOf(rows: readonly TextRow[], isRtl: boolean): Columns | undefined {
  const laid = columnsIn(rows);
  if (laid === undefined || !isTable(isRtl ? laid.byColumn.toReversed() : laid.byColumn, rows))
    return undefined;
  const { ranges, byColumn } = laid;
  const filled = byColumn.map((own, at): Range =>
    own.length === 0
      ? (ranges[at] ?? [0, 0])
      : [medianOf(own.map(({ left }) => left)) ?? 0, medianOf(own.map(({ right }) => right)) ?? 0],
  );
  return { ranges, filled, first: isRtl ? ranges.length - 1 : 0 };
}

/** The pages of a table of contents go up, from one column of it to the next, and stand last. */
function areContents(lines: readonly (TextRow | undefined)[], isRtl: boolean): boolean {
  const rows = lines.filter((line) => line !== undefined).filter(isRow);
  const fromLeft = columnsIn(rows)?.byColumn ?? [];
  const columns = isRtl ? fromLeft.toReversed() : fromLeft;
  const last = columns.at(-1);
  if (last === undefined || columns.length > 4) return false;
  const pages = columns
    .slice(1)
    .filter((own) => own.filter((one) => one.isFigure).length >= own.length * MOST_OF);
  return (
    pages.includes(last) &&
    !pages.some(isCounting) &&
    pages.every(isGoingUp) &&
    pages.every((own, at) => {
      const [before, first] = [pages[at - 1]?.at(-1), own.find((one) => one.isFigure)];
      return before === undefined || first === undefined || numberIn(before) <= numberIn(first);
    })
  );
}

function columnsIn(rows: readonly TextRow[]) {
  if (rows.length < LEAST) return undefined;
  const gutters = guttersIn(rows);
  if (gutters.length === 0) return undefined;
  const middles = gutters.map(([from, to]) => (from + to) / 2);
  const places = rows.flatMap((row) => row.places);
  const outer: Range = [
    Math.min(...places.map(({ left }) => left)),
    Math.max(...places.map(({ right }) => right)),
  ];
  const edges = [outer[0], ...middles, outer[1]];
  const ranges = middles.concat(outer[1]).map((to, at): Range => [edges[at] ?? 0, to]);
  const cells = rows.map((row) =>
    ranges.map((range) => row.places.filter((place) => isWithin(place, range))),
  );
  const clashes = cells.filter((row) => row.some((own) => own.length > 1)).length;
  if (clashes > rows.length * CLASHES) return undefined;
  const byColumn = ranges.map((_, at) => cells.flatMap((row) => row[at] ?? []));
  if (places.length < rows.length * ranges.length * FILLED) return undefined;
  return { ranges, byColumn };
}
const middleOf = ({ left, right }: Place) => (left + right) / 2;
const isWithin = (place: Place, [from, to]: Range) =>
  middleOf(place) >= from && middleOf(place) <= to;

/** Whether columns, in the order in which they are read, are those of a table, and not of a list. */
function isTable(columns: readonly (readonly Place[])[], rows: readonly TextRow[]): boolean {
  const size = medianOf(rows.map((row) => row.size)) ?? 10;
  const figures = columns.map(
    (own) => own.filter((place) => place.isFigure).length >= own.length * MOST_OF,
  );
  const values = columns.filter(
    (own, at) => figures[at] === true && !isCounting(own) && isAligned(own, size),
  );
  if (values.length < Math.max(1, (columns.length - 2) / 2)) return false;
  const isLong = columns.some(
    (own) => own.reduce((sum, { clusters }) => sum + clusters.length, 0) > own.length * LONG_CELL,
  );
  if (isLong) return false;
  // The figures on a chart have no names beside them, and stand where its bars end. Its key can stand among them.
  const outer = [0, isCounting(columns[0] ?? []) ? 1 : 0, columns.length - 1];
  const hasNames = outer.some(
    (at) =>
      figures[at] === false && (columns[at] ?? []).filter(isName).length >= rows.length * MOST_OF,
  );
  if (!hasNames && (columns.length === 2 || !isEven(rows, columns))) return false;
  // Those along it have one step.
  if (columns.length <= 4 && values.every(isScale)) return false;
  // A number before a text is its label.
  return columns.length > 2 || (figures[0] === false && figures[1] === true);
}

const isName = ({ clusters }: Place) => /\p{L}{2}/u.test(textOf(clusters));
/** Whether nearly all cells are filled, and nearly all rows as far apart as the others. */
function isEven(rows: readonly TextRow[], columns: readonly (readonly Place[])[]): boolean {
  const steps = rows.slice(1).map(({ baseline }, at) => baseline - (rows[at]?.baseline ?? 0));
  const usual = medianOf(steps) ?? 0;
  const even = steps.filter((step) => Math.abs(step - usual) < usual * 0.1).length;
  const filled = columns.reduce((sum, own) => sum + own.length, 0);
  return filled >= rows.length * columns.length * 0.9 && even >= steps.length * 0.75;
}

const numberIn = (place: Place) =>
  Number.parseInt(withDigits(textOf(place.clusters)).replace(/\D+/gu, ' '));
const isWhole = (place: Place) => /^\D*\p{Nd}+\D*$/u.test(textOf(place.clusters));
/** The numbers of rows, of lines or of formulas: one more each time. */
function isCounting(places: readonly Place[]): boolean {
  const all = places.filter(isWhole).map(numberIn);
  const steps = all.slice(1).map((one, at) => one - (all[at] ?? 0));
  const up = steps.filter((step) => step === 1).length;
  return (
    all.length >= places.length * 0.8 &&
    steps.filter((step) => step === 0 || step === 1).length >= steps.length * 0.8 &&
    up >= steps.length * 0.5
  );
}
/** The first pages of a book have Roman numbers. */
const isRoman = ({ clusters }: Place) => /^[ivxlc]+$/iu.test(textOf(clusters).trim());
function isGoingUp(column: readonly Place[]): boolean {
  const places = column.filter((place) => !isRoman(place));
  const all = places.filter(isWhole).map(numberIn);
  const steps = all.slice(1).map((one, at) => one - (all[at] ?? 0));
  return (
    all.length >= places.length * 0.8 &&
    steps.filter((step) => step >= 0).length >= steps.length * 0.7 &&
    new Set(all).size > 1
  );
}
function isScale(places: readonly Place[]): boolean {
  const all = places.map(({ clusters }) =>
    Number(
      withDigits(textOf(clusters))
        .trim()
        .replace(/[−–]/u, '-')
        .replace(/[^\d.-]/gu, ''),
    ),
  );
  const steps = all.slice(1).map((one, at) => one - (all[at] ?? 0));
  const [first = 0] = steps;
  return (
    all.length > LEAST &&
    first !== 0 &&
    steps.every((step) => Math.abs(step - first) < Math.abs(first) * 0.05)
  );
}
/** Figures of a column have their left ends, their right ends or their middles below each other. */
function isAligned(places: readonly Place[], size: number): boolean {
  return [
    places.map(({ left }) => left),
    places.map(({ right }) => right),
    places.map(middleOf),
  ].some((xs) => {
    const middle = medianOf(xs) ?? 0;
    return xs.filter((x) => Math.abs(x - middle) < size * ALIGNED).length >= xs.length * MOST_OF;
  });
}

/** The columns over which a place stands. */
function columnsAt({ left, right }: Place, { ranges }: Columns): number[] {
  return ranges.flatMap(([from, to], at) =>
    (at === 0 || right > from + 1) && (at === ranges.length - 1 || left < to - 1) ? [at] : [],
  );
}

/** Those over which a good part of it stands. */
const columnsUnder = ({ left, right }: Place, { ranges }: Columns): number[] =>
  ranges.flatMap(([from, to], at) =>
    Math.min(to, right) - Math.max(from, left) >= (right - left) * 0.3 ? [at] : [],
  );

const isAcross = (place: Place, columns: Columns): boolean => {
  const own = columnsUnder(place, columns);
  // Of narrow columns even a title has little over each.
  const isOverMany = columnsAt(place, columns).length > 2;
  return (own.length > 1 || isOverMany) && own.includes(columns.first);
};

/** How many lines above the first row name its columns. */
function headAbove(
  lines: readonly (TextRow | undefined)[],
  from: number,
  free: number,
  columns: Columns,
  step: number,
): number {
  const MOST = 8;
  let kept = 0;
  for (let up = 1; up <= MOST && from - up >= free; up++) {
    const [line, below] = [lines[from - up], lines[from - up + 1]];
    if (line === undefined || below === undefined) break;
    if (below.baseline - line.baseline > Math.max(step * 1.6, line.size * 2.6)) break;
    const { places } = line;
    if (places.some(({ clusters }) => clusters.length > SENTENCE / 2)) break;
    const [left, right] = [columns.ranges[0]?.[0] ?? 0, columns.ranges.at(-1)?.[1] ?? 0];
    const isBeside = places.some((place) => place.right < left || place.left > right);
    if (isBeside) break;
    if (places.length > 1) {
      if (places.some((place) => isAcross(place, columns))) break;
      kept = up;
    } else if (places.every((place) => !columnsAt(place, columns).includes(columns.first)))
      kept = up;
  }
  return kept;
}

const YEAR = /^\D{0,2}(?:19|20)\d{2}(?: ?[-–/] ?\d{2,4})?\D{0,2}$/u;
const isOfYears = (row: TextRow) => {
  const figures = row.places.filter(({ clusters }) => isFigure(textOf(clusters)));
  return (
    figures.length > 0 &&
    figures.every(({ clusters }) => YEAR.test(withDigits(textOf(clusters)).trim()))
  );
};

/** Tells of two lines of a name whether the first word of the second had no room in the first. */
function fullIn({ ranges, first }: Columns) {
  const isRtl = first > 0;
  const [from, to] = ranges[first] ?? [0, 0];
  const width = isRtl ? -from : to;
  return (above: Place, below: Place): boolean => {
    // Only of the names of the rows is it known where their column ends.
    if (below.right <= from || below.left >= to) return false;
    const words = textOf(below.clusters).trim().split(' ');
    const word = ((isRtl ? words.at(-1) : words[0]) ?? '').length;
    const letter = (below.right - below.left) / below.clusters.length;
    return (isRtl ? -above.left : above.right) + letter * (word + 0.5) > width;
  };
}

interface Laid {
  readonly column: number;
  readonly columnSpan: number;
  readonly place: Place;
}

/** The lines down to the first row that has more than years. The name of a group before it is none. */
function headLines(lines: readonly TextRow[], columns: Columns, above: number): number {
  let heads = lines.findIndex((line, at) => at >= above && isRow(line) && !isOfYears(line));
  // Years in every row are what the rows are about.
  if (heads < 0 || lines.slice(heads).filter(isRow).length < 2) return above;
  const isGroup = (line: TextRow | undefined) =>
    line?.places.length === 1 &&
    line.places.every((place) => columnsAt(place, columns).includes(columns.first));
  while (heads > above && isGroup(lines[heads - 1])) heads--;
  return heads;
}

function gridOf(
  lines: readonly TextRow[],
  columns: Columns,
  above: number,
  isDrawn: boolean,
  drawn: readonly number[],
): GridTable {
  const heads = isDrawn ? above : headLines(lines, columns, above);
  const headRows: Laid[][] = [];
  let isOpen = false;
  for (const line of lines.slice(0, heads)) {
    const own = overColumns(line, columns);
    const isWide = own.some(({ columnSpan }) => columnSpan > 1);
    const last = headRows.at(-1);
    // Lines over the same columns are one name.
    const isSame =
      last !== undefined &&
      own.every((one) =>
        last.some(
          ({ column, columnSpan }) => column === one.column && columnSpan === one.columnSpan,
        ),
      );
    if (last !== undefined && (isWide ? isSame : isOpen)) last.push(...own);
    else headRows.push(own);
    isOpen = headRows.at(-1)?.every(({ columnSpan }) => columnSpan === 1) === true;
  }
  const below = lines.slice(heads);
  const body = (rowsBetween(below, drawn) ?? rowsOfText(below, fullIn(columns))).map((group) =>
    laidOut(group, columns),
  );
  const rows = [...headRows, ...body];
  const tops = rows.map((row) =>
    Math.min(...row.flatMap(({ place }) => place.clusters.map(({ top }) => top))),
  );
  const bottom = Math.max(...lines.map((line) => line.bottom));
  const { ranges } = columns;
  const [left, right] = [
    Math.min(...lines.flatMap(({ places }) => places.map((place) => place.left))),
    Math.max(...lines.flatMap(({ places }) => places.map((place) => place.right))),
  ];
  const edges = [left, ...ranges.slice(1).map(([from]) => from), right];
  const cells = rows.flatMap((row, at): GridCell[] => {
    const out: GridCell[] = [];
    for (let column = 0; column < ranges.length;) {
      const own = row.filter((one) => one.column === column);
      const columnSpan = Math.max(1, ...own.map((one) => one.columnSpan));
      const places = own.map(({ place }) => place);
      // Where its text ends, and no line that would tell how far it could go: a second line goes on with it.
      const [from, to] =
        places.length === 0
          ? [edges[column] ?? left, edges[column + columnSpan] ?? right]
          : [
              Math.min(...places.map((place) => place.left)),
              Math.max(...places.map((place) => place.right)),
            ];
      out.push({
        row: at,
        column,
        rowSpan: 1,
        isOneText: true,
        columnSpan,
        clusters: places.flatMap((place) => place.clusters),
        box: [from, tops[at] ?? 0, to, tops[at + 1] ?? bottom],
      });
      column += columnSpan;
    }
    return out;
  });
  return {
    box: [left, tops[0] ?? 0, right, bottom],
    widths: edges.slice(1).map((to, at) => to - (edges[at] ?? 0)),
    rows: rows.length,
    cells,
    ...(headRows.length === 0 ? {} : { headRows: headRows.length }),
  };
}

/**
 * Rows by the lines that are drawn between them, where these part every row from the next: a name of several
 * lines can stand nearer to the figures of its neighbours than to its own.
 */
function rowsBetween(lines: readonly TextRow[], drawn: readonly number[]): TextRow[][] | undefined {
  const bands = new Map<number, TextRow[]>();
  for (const line of lines) {
    const middle = line.baseline - line.size * 0.3;
    const band = drawn.filter((y) => y < middle).length;
    bands.set(band, [...(bands.get(band) ?? []), line]);
  }
  const rows = [...bands.values()];
  const counts = rows.map((own) => own.filter(isRow).length);
  const areAll = counts.every((count) => count <= 1) && counts.filter(Boolean).length >= LEAST;
  return areAll ? rows : undefined;
}

/** The lines of a row, in its columns. A line alone in its row can go through all of them. */
function laidOut(group: readonly TextRow[], columns: Columns): Laid[] {
  const [only] = group;
  if (group.length === 1 && only?.places.length === 1) {
    const [place] = only.places;
    if (place !== undefined && columnsAt(place, columns).length > 1)
      return [{ column: 0, columnSpan: columns.ranges.length, place }];
  }
  return group.flatMap((line) => {
    const taken = new Set<number>();
    return line.places.map((place): Laid => {
      const at = columns.ranges.findIndex((range) => isWithin(place, range));
      const last = columns.ranges.length - 1;
      const own = at >= 0 ? at : middleOf(place) < (columns.ranges[0]?.[0] ?? 0) ? 0 : last;
      // A name that is longer than its column begins in it all the same.
      const over = columnsAt(place, columns);
      const isName = over.includes(columns.first) && !taken.has(columns.first);
      const column = isName ? columns.first : own;
      taken.add(column);
      return { column, columnSpan: 1, place };
    });
  });
}

/**
 * The columns that each place of a line of the head stands over. If none is over more than one, each has its
 * own. Otherwise groups of columns are sought whose middles, or ends, are nearest to those of the places.
 */
function overColumns({ places }: TextRow, columns: Columns): Laid[] {
  // A name that is a little wider than its column still stands over that alone.
  const isWide = places.some((place) => columnsUnder(place, columns).length > 1);
  const used = places.map((place) =>
    Math.max(
      0,
      columns.ranges.findIndex((range) => isWithin(place, range)),
    ),
  );
  if (!isWide && new Set(used).size === used.length)
    return places.map((place, at) => ({ column: used[at] ?? 0, columnSpan: 1, place }));
  return nearestGroups(places, columns);
}

export function nearestGroups(
  places: readonly Place[],
  { filled }: Pick<Columns, 'filled'>,
): Laid[] {
  const count = filled.length;
  const skip = ((filled.at(-1)?.[1] ?? 0) - (filled[0]?.[0] ?? 0)) / count / 10;
  interface Way {
    readonly cost: number;
    readonly laid: readonly Laid[];
  }
  /** The best way for the places so far, by how many columns are used up. */
  let ways: (Way | undefined)[] = Array.from({ length: count + 1 }, (_, at) => ({
    cost: at * skip,
    laid: [],
  }));
  const better = (one: Way | undefined, other: Way) =>
    one === undefined || other.cost < one.cost ? other : one;
  for (const place of places) {
    const next: (Way | undefined)[] = Array.from({ length: count + 1 }, () => undefined);
    for (const [column, way] of ways.entries())
      for (let to = column; way !== undefined && to < count; to++) {
        const [left, right] = [filled[column]?.[0] ?? 0, filled[to]?.[1] ?? 0];
        // Most stand over the middle. One that begins or ends with its columns is not much narrower.
        const spare = Math.abs(right - left - (place.right - place.left)) / 4;
        const away = Math.min(
          Math.abs(place.left - left) + spare,
          Math.abs(place.right - right) + spare,
          Math.abs(middleOf(place) - (left + right) / 2),
        );
        // Few columns are named that the name does not reach, and hardly any that it does is not.
        const reached = filled.flatMap(([from, end], at) =>
          place.left < end && place.right > from ? [at] : [],
        );
        const missed = reached.filter((at) => at < column || at > to).length;
        const own = reached.length - missed;
        const cost = away + skip * (3 * missed + (to - column + 1 - own) / 2);
        const laid = [...way.laid, { column, columnSpan: to - column + 1, place }];
        next[to + 1] = better(next[to + 1], { cost: way.cost + cost, laid });
      }
    for (let at = 1; at <= count; at++) {
      const before = next[at - 1];
      if (before !== undefined)
        next[at] = better(next[at], { ...before, cost: before.cost + skip });
    }
    ways = next;
  }
  const last = ways[count];
  // More names than columns: each stands where it stands.
  return last === undefined
    ? places.map((place, at) => ({ column: Math.min(at, count - 1), columnSpan: 1, place }))
    : [...last.laid];
}

/**
 * A table whose head alone has lines around its cells, and its rows below. The head can have fewer columns than
 * these. Undefined if they do not fit.
 */
export function joinedToHead(head: GridTable, body: GridTable): GridTable | undefined {
  const size = medianOf(body.cells.flatMap(({ clusters }) => clusters.map((one) => one.size)));
  const room = body.box[1] - head.box[3];
  if (room < -2 || room > (size ?? 10) * 2) return undefined;
  const edges = edgesOf(head);
  /** For each column of the rows, the one of the head above it, by the middle of what is in it. */
  const above = body.widths.map((_, column) => {
    const own = body.cells.filter(
      (cell) => cell.column === column && cell.columnSpan === 1 && cell.clusters.length > 0,
    );
    const middle = medianOf(own.map(({ box }) => (box[0] + box[2]) / 2));
    return middle === undefined ? -1 : edges.findLastIndex((edge) => middle >= edge);
  });
  const count = head.widths.length;
  const isBelow =
    above.every((one, at) => one >= 0 && one < count && one >= (above[at - 1] ?? 0)) &&
    head.widths.every((_, column) => above.includes(column));
  if (!isBelow) return undefined;
  const spanOf = (from: number, to: number) =>
    above.filter((column) => column >= from && column < to).length;
  const own = edgesOf(body);
  return {
    box: [head.box[0], head.box[1], head.box[2], body.box[3]],
    // Its lines say where a column ends, if it has one for each.
    widths:
      count === above.length ? head.widths : own.slice(1).map((to, at) => to - (own[at] ?? 0)),
    rows: head.rows + body.rows,
    cells: [
      ...head.cells.map((cell) => ({
        ...cell,
        column: spanOf(0, cell.column),
        columnSpan: spanOf(cell.column, cell.column + cell.columnSpan),
      })),
      ...body.cells.map((cell) => ({ ...cell, row: cell.row + head.rows })),
    ],
    headRows: isHeadAlone(head) ? head.rows + (body.headRows ?? 0) : headRowsOf(head),
  };
}
/** Rows with lines can be the first of the table too, with or without its head. */
const rowsWithFigures = ({ rows, cells }: GridTable) =>
  Array.from({ length: rows }, (_, row) => {
    const own = cells.filter((cell) => cell.row === row).map(({ clusters }) => textOf(clusters));
    const figures = own.filter((text) => isFigure(text) && !YEAR.test(withDigits(text).trim()));
    return figures.length > 0 && figures.length >= (own.length - 2) / 2;
  });
const isHeadAlone = (head: GridTable) => !rowsWithFigures(head).includes(true);
function headRowsOf(head: GridTable): number {
  if (head.headRows !== undefined) return head.headRows;
  let rows = rowsWithFigures(head).indexOf(true);
  // The name of a group stands beside empty cells, at one side or at both.
  const isGroup = (row: number) =>
    head.cells
      .filter((cell) => cell.row === row && textOf(cell.clusters).trim() !== '')
      .every(({ column }) => column === 0 || column === head.widths.length - 1);
  while (rows > 0 && isGroup(rows - 1)) rows--;
  return rows;
}
function edgesOf({ box, widths }: GridTable): number[] {
  const edges = [box[0]];
  for (const width of widths) edges.push((edges.at(-1) ?? 0) + width);
  return edges;
}
