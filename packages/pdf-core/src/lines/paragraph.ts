import type { PageLine } from './page-lines.ts';

/** Which edge of a line stays when it gets longer or shorter: "both" has even edges, "middle" none. */
export interface Alignment {
  readonly kind: 'start' | 'end' | 'both' | 'middle';
  /** For running text: where its column ends. */
  readonly limit?: number;
}

/** Shares of the size of the letters: what counts as the same place, and what as the middle. */
const [SAME, MIDDLE] = [0.15, 0.25];
/** From one line of a paragraph to the next. */
const [NEAREST, FARTHEST, SAME_STEP] = [0.5, 2.3, 0.2];
/** Spaces this much wider or narrower than in the font were made to fill a line. */
const SPREAD = 0.04;
/** Words in most lines of running text. A cell of a table has fewer. */
const RUNNING = 4;

const isNumber = (text: string) =>
  /^[\p{Sc}\s\d.,:'%()+\u2212/-]*\d[\p{Sc}\s\d.,:'%()+\u2212/-]*$/u.test(text);

/** The kind of a line is judged by its whole paragraph, or by the page where it stands alone. */
export function alignmentOf(
  line: PageLine,
  lines: readonly PageLine[],
  /** Where the page begins and ends, along the line. */
  [pageLeft, pageRight]: readonly [number, number],
): Alignment {
  const isSame = (one: number, other: number) => Math.abs(one - other) <= line.size * SAME;
  const like = lines.filter((other) => other.turn === line.turn);
  const own = paragraphOf(line, like);
  if (own.length === 1) return aloneOn(line, like, [pageLeft, pageRight]);

  const [first, last] = [own[0], own.at(-1)];
  const most = (values: readonly number[]) =>
    values.reduce(
      (best, value) => {
        const count = values.filter((one) => isSame(one, value)).length;
        return count > best.count ? { value, count } : best;
      },
      { value: 0, count: 0 },
    );
  const [starts, ends] = [most(own.map(({ left }) => left)), most(own.map(({ right }) => right))];
  if (own.every((one) => one.words.length <= 2 && isNumber(one.text)) && ends.count === own.length)
    return { kind: 'end' };
  const isRunning =
    own.length >= 3 && own.filter(({ words }) => words.length >= RUNNING).length * 2 > own.length;
  const column = isRunning
    ? {
        limit: Math.max(
          ...like
            .filter(({ left, size }) => Math.abs(left - starts.value) < size * 0.5)
            .map(({ right }) => right),
          line.right,
        ),
      }
    : {};
  // The first line of a paragraph can be set in, and the last one is as long as its words.
  const others = own.filter((one) => one !== last);
  const areFull = others.every(({ right, words }) => isSame(right, ends.value) && words.length > 1);
  const areEven = areFull && own.every((one) => one === first || isSame(one.left, starts.value));
  if (areEven && (own.length >= 3 || isSpread(first))) {
    if (line !== last || isSame(line.right, ends.value)) return { kind: 'both' };
    return { kind: 'start', limit: ends.value };
  }
  if (starts.count * 2 > own.length || starts.count > ends.count)
    return { kind: 'start', ...column };
  if (ends.count === own.length || ends.count > starts.count + 1) return { kind: 'end' };
  const middle = (one: PageLine) => (one.left + one.right) / 2;
  if (own.every((one) => Math.abs(middle(one) - middle(line)) < line.size * MIDDLE))
    return { kind: 'middle' };
  if (ends.count > starts.count) return { kind: 'end' };
  return { kind: 'start', ...column };
}

function aloneOn(
  line: PageLine,
  lines: readonly PageLine[],
  [pageLeft, pageRight]: readonly [number, number],
): Alignment {
  const [left, right] = [
    Math.min(...lines.map((one) => one.left)),
    Math.max(...lines.map((one) => one.right)),
  ];
  const middle = (line.left + line.right) / 2;
  const isIn = (from: number, to: number) =>
    Math.abs(middle - (from + to) / 2) < line.size * MIDDLE;
  const isSetIn = line.left - left > line.size * 2 || lines.length === 1;
  if (
    isSetIn &&
    line.left - pageLeft > line.size * 2 &&
    ((lines.length > 1 && isIn(left, right)) || isIn(pageLeft, pageRight))
  )
    return { kind: 'middle' };
  const isAtEnd = lines.some(
    (other) => other !== line && Math.abs(other.right - line.right) < line.size * SAME,
  );
  return { kind: isSetIn && isAtEnd && middle > (left + right) / 2 ? 'end' : 'start' };
}

/** The lines above and below, as long as they follow each other at the same distance. From the top down. */
export function paragraphOf(line: PageLine, lines: readonly PageLine[]): PageLine[] {
  const next = (from: PageLine, side: 1 | -1) => {
    const steps = lines
      .filter(
        (other) =>
          other.turn === from.turn &&
          Math.abs(other.size - from.size) < from.size * 0.15 &&
          Math.min(other.right, from.right) > Math.max(other.left, from.left),
      )
      .map((other) => ({ other, by: (other.across - from.across) * side }))
      .filter(({ by }) => by > from.size * NEAREST && by < from.size * FARTHEST);
    return steps.sort((a, b) => a.by - b.by)[0];
  };
  const [above, below] = [next(line, 1), next(line, -1)];
  const step = Math.min(above?.by ?? Infinity, below?.by ?? Infinity);
  const own = [line];
  for (const side of [1, -1] as const)
    for (let at = line; ;) {
      const found = next(at, side);
      if (found === undefined || Math.abs(found.by - step) > line.size * SAME_STEP) break;
      if (side === 1) own.unshift(found.other);
      else own.push(found.other);
      at = found.other;
    }
  return own;
}

function isSpread(line: PageLine | undefined): boolean {
  const gaps = line === undefined ? [] : gapsOf(line);
  const own = line === undefined ? undefined : spaceOf(line);
  const middle = gaps.toSorted((a, b) => a - b)[Math.floor(gaps.length / 2)];
  return own !== undefined && middle !== undefined && Math.abs(middle / own - 1) > SPREAD;
}

/** Between the words of a line. */
export const gapsOf = ({ words, letters }: PageLine): number[] =>
  words
    .slice(1)
    .map(
      ({ first }, nth) =>
        (letters[first]?.left ?? 0) - (letters[words[nth]?.last ?? 0]?.right ?? 0),
    );

/** How wide the font makes a space, on the page. Undefined where it has none. */
export function spaceOf({ letters }: PageLine): number | undefined {
  const show = letters[0]?.glyph.show;
  const code = show?.font.typed.get(' ') ?? show?.font.blank;
  if (show === undefined || code === undefined) return undefined;
  const width = (show.font.widthOf(code) / 1000) * show.size + show.letterSpace;
  return width <= 0 ? undefined : width * show.stretch * Math.hypot(show.matrix[0], show.matrix[1]);
}
