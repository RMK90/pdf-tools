import type { Box } from '@pdf-tools/reading';
import type { Grey } from './picture.ts';

/**
 * The lines that are drawn on a scanned page, such as those of a table (docs/tools/scan-to-excel.md). They come
 * in points, on the page turned back by its slant, as the words do.
 */
export interface LinesOf {
  /** In points, as the page shows. */
  readonly size: readonly [width: number, height: number];
  readonly dpi: number;
  /** How far the print leans, clockwise in degrees. */
  readonly slant: number;
  /** Of the words that were read, in points on the level page. */
  readonly words: readonly Box[];
}

/** On a page with even light. A thin line covers its dots in part, and so is no darker than this. */
const DARK = 190;
/** In inches: pieces of a line that are looked at by themselves, and how thick one can be. */
const PIECE = 0.1;
const THICKEST = 0.05;
/** So much of a piece is dark, and so much of a line is there. */
const FULL = 0.8;
const WHOLE = 0.75;
/** Pieces that can be missing in a row, as where the print is broken. */
const MISSING = 2;
/** In inches. A shorter one is a dash or the stem of a letter. */
const SHORTEST = { across: 0.35, upright: 0.25 };
/** In dots, from one piece to the next, beside the slant of the page. */
const OFF = 2.5;

interface Chain {
  /** In dots: along the line, and beside it. */
  readonly from: readonly [along: number, beside: number];
  to: readonly [along: number, beside: number];
  last: number;
  count: number;
  readonly first: number;
}

export function drawnLines(even: Grey, { size, dpi, slant, words }: LinesOf): Box[] {
  const { width, height } = even;
  const slope = Math.tan((slant * Math.PI) / 180);
  const isDark = (x: number, y: number) =>
    x >= 0 && x < width && y >= 0 && y < height && (even.dots[y * width + x] ?? 255) < DARK;
  const across = chainsOf(piecesAcross(even, dpi), dpi, slope, SHORTEST.across).map((chain) =>
    toItsEnds(chain, slope, pieceSize(dpi), isDark),
  );
  // Down the page, a line that leans clockwise goes to the left.
  const upright = chainsOf(piecesDown(even, dpi), dpi, -slope, SHORTEST.upright).map((chain) =>
    toItsEnds(chain, -slope, pieceSize(dpi), (along, beside) => isDark(beside, along)),
  );
  const [sin, cos] = [Math.sin, Math.cos].map((of) => of((slant * Math.PI) / 180)) as [
    number,
    number,
  ];
  const [toWidth, toHeight] = [size[0] / width, size[1] / height];
  const level = ([x, y]: readonly [number, number]) => {
    const [right, down] = [x - width / 2, y - height / 2];
    return [
      (right * cos + down * sin + width / 2) * toWidth,
      (down * cos - right * sin + height / 2) * toHeight,
    ] as const;
  };
  const lines = [
    ...across.map(({ from, to }) => {
      const [one, other] = [level(from), level(to)];
      const y = (one[1] + other[1]) / 2;
      return [one[0], y - HALF, other[0], y + HALF] as const;
    }),
    ...upright.map(({ from, to }) => {
      const [one, other] = [level([from[1], from[0]]), level([to[1], to[0]])];
      const x = (one[0] + other[0]) / 2;
      return [x - HALF, one[1], x + HALF, other[1]] as const;
    }),
  ];
  return lines.filter((line) => !isInWords(line, words));
}
/** In points. How thick a line is says nothing to anybody. */
const HALF = 0.5;

/** The long strokes of Arabic letters, and the stems of large ones. */
function isInWords([left, top, right, bottom]: Box, words: readonly Box[]): boolean {
  const [x, y] = [(left + right) / 2, (top + bottom) / 2];
  const isAcross = right - left > bottom - top;
  const inside = words.filter((box) =>
    isAcross ? y > box[1] && y < box[3] : x > box[0] && x < box[2],
  );
  const covered = inside.reduce(
    (sum, box) =>
      sum +
      Math.max(
        0,
        isAcross
          ? Math.min(right, box[2]) - Math.max(left, box[0])
          : Math.min(bottom, box[3]) - Math.max(top, box[1]),
      ),
    0,
  );
  return covered > 0.5 * Math.max(right - left, bottom - top);
}

/** Where a piece of a line is, in the middle of its thickness: piece by piece along the line. */
type Pieces = readonly (readonly number[])[];
const pieceSize = (dpi: number) => Math.max(4, Math.round(dpi * PIECE));

function piecesAcross({ width, height, dots }: Grey, dpi: number): Pieces {
  const side = pieceSize(dpi);
  const count = Math.floor(width / side);
  const runs = Array.from({ length: count }, () => new Runs(dpi * THICKEST));
  for (let y = 0; y + 1 < height; y++)
    for (let piece = 0, at = y * width; piece < count; piece++) {
      let dark = 0;
      // A line that leans goes from one row of dots to the next within a piece.
      for (const end = at + side; at < end; at++)
        if ((dots[at] ?? 255) < DARK || (dots[at + width] ?? 255) < DARK) dark++;
      runs[piece]?.add(y, dark >= side * FULL);
    }
  return runs.map((own) => own.end(height));
}

function piecesDown({ width, height, dots }: Grey, dpi: number): Pieces {
  const side = pieceSize(dpi);
  const counts = new Uint8Array(width);
  return Array.from({ length: Math.floor(height / side) }, (_, piece) => {
    counts.fill(0);
    for (let y = piece * side; y < (piece + 1) * side; y++)
      for (let x = 0, at = y * width; x + 1 < width; x++, at++)
        if ((dots[at] ?? 255) < DARK || (dots[at + 1] ?? 255) < DARK)
          counts[x] = (counts[x] ?? 0) + 1;
    const runs = new Runs(dpi * THICKEST);
    for (let x = 0; x < width; x++) runs.add(x, (counts[x] ?? 0) >= side * FULL);
    return runs.end(width);
  });
}

/** Neighbours that are dark, as one. Thicker ones are a shade or a picture. */
class Runs {
  readonly #middles: number[] = [];
  readonly #thickest: number;
  #from = -1;

  constructor(thickest: number) {
    this.#thickest = thickest;
  }

  add(at: number, isDark: boolean): void {
    if (isDark && this.#from < 0) this.#from = at;
    else if (!isDark && this.#from >= 0) this.end(at);
  }

  end(at: number): readonly number[] {
    if (this.#from >= 0 && at - this.#from <= this.#thickest)
      this.#middles.push((this.#from + at) / 2);
    this.#from = -1;
    return this.#middles;
  }
}

/** A line begins and ends within a piece: from the middle of the last one, out to where nothing is dark. */
function toItsEnds(
  { from, to }: Chain,
  slope: number,
  side: number,
  isDark: (along: number, beside: number) => boolean,
): Pick<Chain, 'from' | 'to'> {
  const end = ([along, beside]: Chain['from'], by: 1 | -1): Chain['from'] => {
    // The place beside the line is that of the middle of its piece.
    const middle = along - (by * side) / 2;
    let last = 0;
    for (let step = 1; step <= side * 1.5 && step - last <= GAP; step++) {
      const own = Math.floor(beside + by * step * slope);
      if ([-1, 0, 1].some((off) => isDark(Math.floor(middle) + by * step, own + off))) last = step;
    }
    return [middle + by * last, beside + by * last * slope];
  };
  return { from: end(from, -1), to: end(to, 1) };
}
/** In dots, within the end of a line. */
const GAP = 3;

/** Pieces that go on from each other. */
function chainsOf(pieces: Pieces, dpi: number, slope: number, shortest: number): Chain[] {
  const side = pieceSize(dpi);
  const done: Chain[] = [];
  let open: Chain[] = [];
  for (const [at, middles] of pieces.entries()) {
    const free = new Set(middles);
    const next: Chain[] = [];
    for (const chain of open) {
      const steps = at - chain.last;
      const wanted = chain.to[1] + steps * side * slope;
      const [best] = [...free].sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted));
      if (best !== undefined && Math.abs(best - wanted) <= OFF) {
        free.delete(best);
        chain.to = [(at + 1) * side, best];
        chain.last = at;
        chain.count++;
        next.push(chain);
      } else if (steps <= MISSING) next.push(chain);
      else done.push(chain);
    }
    for (const middle of free)
      next.push({
        from: [at * side, middle],
        to: [(at + 1) * side, middle],
        last: at,
        count: 1,
        first: at,
      });
    open = next;
  }
  return [...done, ...open].filter(
    ({ first, last, count, from, to }) =>
      to[0] - from[0] >= shortest * dpi && count >= (last - first + 1) * WHOLE,
  );
}
