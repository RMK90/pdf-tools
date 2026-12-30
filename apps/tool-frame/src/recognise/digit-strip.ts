import type { Grey } from './picture.ts';

/** Rows of what the reader of digits sees. */
export const ROWS = 28;
/** How tall the digits are in it, of these rows. */
const TALL = 18;
/** Longer than any number, in columns. */
const MOST_COLUMNS = 1600;
const INK = 140;

/** A picture of one word, from 0 for paper to 1 for ink, row by row, with its digits at one height. */
export interface Strip {
  readonly columns: number;
  readonly dots: Float32Array;
}

/** What the line says of a word that says too little of itself, such as a single ٠. In dots of the picture. */
export interface LineFacts {
  /** How tall words of the line usually are. */
  readonly tall: number;
  /** Where the middle of a digit would be. */
  readonly middle: number;
}

/**
 * Digits are of one height, so the signs that hang together say it: the one in the middle of all heights,
 * whatever letters or brackets stand beside them. The dot that means nought is as small as a full stop, so
 * what is much lower than the line has no say.
 */
export function stripOf(cut: Grey, line: LineFacts): Strip {
  const signs = signsIn(cut).filter(({ top, bottom }) => bottom - top >= 0.45 * line.tall);
  const height = Math.min(
    middleOf(signs.map(({ top, bottom }) => bottom - top)) ?? 0.62 * line.tall,
    1.1 * line.tall,
  );
  const middle = middleOf(signs.map(({ top, bottom }) => (top + bottom) / 2)) ?? line.middle;

  const step = height / TALL;
  const columns = Math.max(8, Math.min(MOST_COLUMNS, Math.round(cut.width / step)));
  const dark = darkest(cut);
  const { width, height: rows, dots } = cut;
  const dot = (x: number, y: number) =>
    x < 0 || y < 0 || x >= width || y >= rows ? 255 : (dots[y * width + x] ?? 255);
  /** Of a larger picture, several places are taken for each dot. */
  const times = Math.ceil(step);
  const strip = new Float32Array(ROWS * columns);
  for (let row = 0; row < ROWS; row++)
    for (let column = 0; column < columns; column++) {
      let sum = 0;
      for (let down = 0; down < times; down++)
        for (let across = 0; across < times; across++) {
          const x = (column + (across + 0.5) / times) * step - 0.5;
          const y = middle + (row + (down + 0.5) / times - ROWS / 2) * step - 0.5;
          const [left, top] = [Math.floor(x), Math.floor(y)];
          const [a, b] = [x - left, y - top];
          sum +=
            (1 - b) * ((1 - a) * dot(left, top) + a * dot(left + 1, top)) +
            b * ((1 - a) * dot(left, top + 1) + a * dot(left + 1, top + 1));
        }
      const ink = (255 - sum / (times * times)) / (255 - dark);
      strip[row * columns + column] = Math.min(1, Math.max(0, ink));
    }
  return { columns, dots: strip };
}

/** What the ink is like, however pale: a hundredth of all dots is as dark or darker. */
function darkest({ dots }: Grey): number {
  const seen = new Uint32Array(256);
  for (const value of dots) seen[value] = (seen[value] ?? 0) + 1;
  let [value, below] = [0, 0];
  while (value < 200 && (below += seen[value] ?? 0) < dots.length / 100) value++;
  return Math.min(200, value);
}

const middleOf = (values: readonly number[]): number | undefined =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];

/** From where to where everything reaches that hangs together. */
function signsIn({
  width,
  height,
  dots,
}: Grey): { readonly top: number; readonly bottom: number }[] {
  const isSeen = new Uint8Array(dots.length);
  const signs: { top: number; bottom: number }[] = [];
  for (let start = 0; start < dots.length; start++) {
    if (isSeen[start] === 1 || (dots[start] ?? 255) >= INK) continue;
    const next = [start];
    isSeen[start] = 1;
    let [top, bottom] = [height, 0];
    for (let at = next.pop(); at !== undefined; at = next.pop()) {
      const [x, y] = [at % width, Math.floor(at / width)];
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
      for (let v = Math.max(0, y - 1); v <= Math.min(height - 1, y + 1); v++)
        for (let u = Math.max(0, x - 1); u <= Math.min(width - 1, x + 1); u++) {
          const near = v * width + u;
          if (isSeen[near] === 1 || (dots[near] ?? 255) >= INK) continue;
          isSeen[near] = 1;
          next.push(near);
        }
    }
    signs.push({ top, bottom });
  }
  return signs;
}

/** Whether the sign at a place, a share of the length of the strip, has paper that is closed in by ink. */
export function hasLoop({ columns, dots }: Strip, at: number): boolean {
  const isInk = (place: number) => (dots[place] ?? 0) > 0.4;
  const own = Math.floor(at * columns);
  const start = Array.from({ length: dots.length }, (_, place) => place)
    .filter(isInk)
    .reduce<number | undefined>((best, place) => {
      const far = (one: number) => Math.abs((one % columns) - own);
      return best === undefined || far(place) < far(best) ? place : best;
    }, undefined);
  if (start === undefined) return false;
  const reached = (from: readonly number[], isIn: (place: number) => boolean, isRound: boolean) => {
    const seen = new Set(from.filter(isIn));
    for (const place of seen) {
      const [x, y] = [place % columns, Math.floor(place / columns)];
      for (const [across, down] of isRound ? [...SIDES, ...CORNERS] : SIDES) {
        const [u, v] = [x + across, y + down];
        const next = v * columns + u;
        if (u >= 0 && u < columns && v >= 0 && v < ROWS && isIn(next)) seen.add(next);
      }
    }
    return seen;
  };
  const sign = reached([start], isInk, true);
  const edge = Array.from({ length: dots.length }, (_, place) => place).filter(
    (place) =>
      place < columns ||
      place >= dots.length - columns ||
      [0, columns - 1].includes(place % columns),
  );
  return dots.length - sign.size > reached(edge, (place) => !sign.has(place), false).size;
}
const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const CORNERS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;
