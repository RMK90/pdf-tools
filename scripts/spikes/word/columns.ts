import type { Box } from '../../../packages/reading/src/index.ts';
import type { StyledLetter } from './page.ts';

/**
 * Columns of a page: the upright strip without letters that the most text stands beside. The reader of
 * "pdf-to-text" looks for it beside the first lines alone, and so mixes columns that begin with a short
 * heading. This one tries every place across the page, and looks again on both sides.
 */
export interface Region {
  /** The letters of each column, in the order in which the columns are read. */
  readonly columns: readonly (readonly StyledLetter[])[];
}

interface Row {
  readonly baseline: number;
  readonly size: number;
  readonly letters: StyledLetter[];
  /** Stretches of text from left to right. A ruled table counts as one, and ends the columns. */
  spans: [number, number][];
}

const LEAST_WIDTH = 85;
const LEAST_ROWS = 3;
const HALF_GAP = 3;

export function regionsOf(
  letters: readonly StyledLetter[],
  walls: readonly Box[],
  isRtl: boolean,
): Region[] {
  const rows = rowsOf(letters, walls);
  const cut = bestCut(rows);
  if (cut === undefined) return letters.length === 0 ? [] : [{ columns: [letters] }];
  const { from, to, x } = cut;
  const lettersIn = (some: readonly Row[]) => some.flatMap((row) => row.letters);
  const within = lettersIn(rows.slice(from, to));
  const sides = [
    within.filter((letter) => letter.left < x),
    within.filter((letter) => letter.left >= x),
  ];
  const inside = (isRtl ? sides.reverse() : sides).map((side) => regionsOf(side, [], isRtl));
  const outside = (some: readonly Row[]) =>
    regionsOf(lettersIn(some), some.filter((row) => row.letters.length === 0).map(wallOf), isRtl);
  return [
    ...outside(rows.slice(0, from)),
    { columns: inside.flat().flatMap(({ columns }) => columns) },
    ...outside(rows.slice(to)),
  ];
}

const wallOf = ({ baseline, spans }: Row): Box => [
  spans[0]?.[0] ?? 0,
  baseline,
  spans[0]?.[1] ?? 0,
  baseline,
];

function rowsOf(letters: readonly StyledLetter[], walls: readonly Box[]): Row[] {
  const rows: Row[] = walls.map(([left, top, right, bottom]) => ({
    baseline: (top + bottom) / 2,
    size: 0,
    letters: [],
    spans: [[left, right]],
  }));
  for (const letter of letters.toSorted((a, b) => a.baseline - b.baseline)) {
    const row = rows.findLast(
      ({ baseline, size }) =>
        Math.abs(baseline - letter.baseline) < Math.min(size, letter.size) * 0.3,
    );
    if (row === undefined)
      rows.push({ baseline: letter.baseline, size: letter.size, letters: [letter], spans: [] });
    else row.letters.push(letter);
  }
  for (const row of rows) {
    const ink = row.letters.filter(({ text }) => text.trim() !== '');
    for (const { left, right } of ink.sort((a, b) => a.left - b.left)) {
      const last = row.spans.at(-1);
      if (last !== undefined && left - last[1] < row.size * 0.9) last[1] = Math.max(last[1], right);
      else row.spans.push([left, right]);
    }
  }
  return rows.filter(({ spans }) => spans.length > 0).sort((a, b) => a.baseline - b.baseline);
}

function bestCut(rows: readonly Row[]): { from: number; to: number; x: number } | undefined {
  const all = rows.flatMap(({ spans }) => spans);
  const [left, right] = [Math.min(...all.map(([a]) => a)), Math.max(...all.map(([, b]) => b))];
  let best: { from: number; to: number; x: number; weight: number; places: number[] } | undefined;
  for (let x = left + LEAST_WIDTH; x <= right - LEAST_WIDTH; x += 2) {
    const crosses = ({ spans }: Row) =>
      spans.some(([a, b]) => a < x + HALF_GAP && b > x - HALF_GAP);
    for (let from = 0; from < rows.length;) {
      let to = from;
      while (to < rows.length && !crosses(rows[to] as Row)) to++;
      const weight = weightOf(rows.slice(from, to), x);
      if (weight > 0 && weight === best?.weight && best.from === from) best.places.push(x);
      else if (weight > (best?.weight ?? 0)) best = { from, to, x, weight, places: [x] };
      from = to + 1;
    }
  }
  return best && { ...best, x: best.places[Math.floor(best.places.length / 2)] ?? best.x };
}

/** How much text stands beside the strip. Nothing, unless both sides are filled as text fills a column. */
function weightOf(rows: readonly Row[], x: number): number {
  const sides = [
    rows.map(({ spans }) => spans.filter(([a]) => a < x)),
    rows.map(({ spans }) => spans.filter(([a]) => a >= x)),
  ].map((side) => side.filter((spans) => spans.length > 0));
  const isFilled = sides.every((side) => {
    if (side.length < LEAST_ROWS) return false;
    const flat = side.flat();
    const width = Math.max(...flat.map(([, b]) => b)) - Math.min(...flat.map(([a]) => a));
    // Only one stretch of text, as wide as the column: the cells of a table are several, or short.
    const full = side.filter((spans) => {
      const ink = spans.reduce((sum, [a, b]) => sum + b - a, 0);
      return ink > width * 0.6;
    });
    return width > LEAST_WIDTH && full.length >= side.length * 0.5;
  });
  return isFilled ? rows.reduce((sum, { letters }) => sum + letters.length, 0) : 0;
}
