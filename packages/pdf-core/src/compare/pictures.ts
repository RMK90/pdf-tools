import type * as mupdf from 'mupdf';
import type { ShareBox } from '../engine.ts';

/** A page as it looks, one point to a pixel, or fewer for very large ones. */
export interface Look {
  readonly width: number;
  readonly height: number;
  readonly stride: number;
  /** Red, green and blue of every pixel. */
  readonly pixels: Uint8ClampedArray;
}

const LONGEST_SIDE = 1500;
/** Sides of the squares that are compared, in pixels. */
const SQUARE = 8;
/** A pixel this much darker, lighter or more coloured can be seen. */
const VISIBLE = 48;
/** So many of the 64 in a square. Fewer are the edge of something that moved by a hair. */
const LEAST_PIXELS = 3;
/** A light shade over the whole square is seen too, although no pixel changes much. */
const LEAST_SHADE = 8;
/** Squares with this many others between them belong to one thing. */
const NEAR = 2;
/** More things than this on one page are shown as one. */
const MOST_THINGS = 12;

/**
 * Draws both pages. The pixels stay in the memory of the engine, since copies of every page keep the
 * browser busy with clearing up, so they can only be used inside "work".
 */
export function withLooks<Result>(
  mu: typeof mupdf,
  pages: readonly [mupdf.Page, mupdf.Page],
  work: (before: Look, after: Look) => Result,
): Result {
  const drawn: mupdf.Pixmap[] = [];
  try {
    const [before, after] = pages.map((page) => {
      const [x0, y0, x1, y1] = page.getBounds();
      const scale = Math.min(1, LONGEST_SIDE / Math.max(x1 - x0, y1 - y0));
      const matrix = mu.Matrix.scale(scale, scale);
      const pixmap = page.toPixmap(matrix, mu.ColorSpace.DeviceRGB, false, true);
      drawn.push(pixmap);
      return pixmap;
    }) as [mupdf.Pixmap, mupdf.Pixmap];
    // Only now: drawing can move the memory.
    return work(lookOf(before), lookOf(after));
  } finally {
    for (const pixmap of drawn) pixmap.destroy();
  }
}

const lookOf = (pixmap: mupdf.Pixmap): Look => ({
  width: pixmap.getWidth(),
  height: pixmap.getHeight(),
  stride: pixmap.getStride(),
  pixels: pixmap.getPixels(),
});

/** Areas that look different, without those that are known to. Both pages must have the same size. */
export function differentAreas(
  before: Look,
  after: Look,
  known: readonly ShareBox[],
  /** Letters may move by less than a pixel, as when a page is written anew. */
  { mayMove = false }: { readonly mayMove?: boolean } = {},
): ShareBox[] {
  // Rounding can make one of them a pixel larger.
  const [width, height] = [
    Math.min(before.width, after.width),
    Math.min(before.height, after.height),
  ];
  const [columns, rows] = [Math.ceil(width / SQUARE), Math.ceil(height / SQUARE)];
  const isKnown = new Uint8Array(columns * rows);
  for (const { x, y, width, height } of known) {
    // One pixel more on every side, for soft edges.
    const from = [x * before.width - 1, y * before.height - 1] as const;
    const to = [(x + width) * before.width + 1, (y + height) * before.height + 1] as const;
    for (let row = squareAt(from[1], rows); row <= squareAt(to[1], rows); row++)
      isKnown.fill(
        1,
        row * columns + squareAt(from[0], columns),
        row * columns + squareAt(to[0], columns) + 1,
      );
  }
  const differs = new Uint8Array(columns * rows);
  for (let row = 0; row < rows; row++) {
    if (isRowSame(before, after, row)) continue;
    for (let column = 0; column < columns; column++) {
      const at = row * columns + column;
      if (isKnown[at] === 0 && isSquareDifferent(before, after, column, row, mayMove))
        differs[at] = 1;
    }
  }
  const things = thingsIn(differs, columns, rows);
  const share = ([left, top, right, bottom]: Area): ShareBox => ({
    x: (left * SQUARE) / before.width,
    y: (top * SQUARE) / before.height,
    width: Math.min(1, ((right + 1) * SQUARE) / before.width) - (left * SQUARE) / before.width,
    height: Math.min(1, ((bottom + 1) * SQUARE) / before.height) - (top * SQUARE) / before.height,
  });
  return (things.length > MOST_THINGS ? [things.reduce(around)] : things).map(share);
}

const squareAt = (pixel: number, count: number) =>
  Math.min(Math.max(Math.floor(pixel / SQUARE), 0), count - 1);

/** Most rows of most pages, and by far the quickest to find out. */
function isRowSame(before: Look, after: Look, row: number): boolean {
  const { stride, pixels } = before;
  const [width, height] = [
    Math.min(before.width, after.width),
    Math.min(before.height, after.height),
  ];
  const others = after.pixels;
  for (let y = row * SQUARE; y < Math.min((row + 1) * SQUARE, height); y++) {
    const [from, shift] = [y * stride, y * (after.stride - stride)];
    for (let at = from; at < from + width * 3; at++)
      if (pixels[at] !== others[at + shift]) return false;
  }
  return true;
}

function isSquareDifferent(
  before: Look,
  after: Look,
  column: number,
  row: number,
  mayMove: boolean,
): boolean {
  let [visible, shade, count] = [0, 0, 0];
  for (let y = row * SQUARE; y < Math.min((row + 1) * SQUARE, before.height, after.height); y++) {
    for (
      let x = column * SQUARE;
      x < Math.min((column + 1) * SQUARE, before.width, after.width);
      x++
    ) {
      let most = 0;
      for (let colour = 0; colour < 3; colour++) {
        const one = before.pixels[y * before.stride + x * 3 + colour] ?? 0;
        const other = after.pixels[y * after.stride + x * 3 + colour] ?? 0;
        most = Math.max(most, Math.abs(one - other));
      }
      if (mayMove && most > LEAST_SHADE && hasSameInk(before, after, x, y)) most = 0;
      if (most > VISIBLE) visible++;
      shade += most;
      count++;
    }
  }
  return visible >= LEAST_PIXELS || shade > LEAST_SHADE * count;
}

/**
 * Whether there is as much ink around a pixel in both. A letter that moves by a hair gives some of its
 * ink to the pixel beside it. One that is gone takes a third of it or more along.
 */
function hasSameInk(before: Look, after: Look, x: number, y: number): boolean {
  const [right, bottom] = [
    Math.min(before.width, after.width) - 1,
    Math.min(before.height, after.height) - 1,
  ];
  for (let colour = 0; colour < 3; colour++) {
    let [one, other, count, least, most] = [0, 0, 0, 255, 0];
    for (let row = Math.max(0, y - 1); row <= Math.min(bottom, y + 1); row++)
      for (let column = Math.max(0, x - 1); column <= Math.min(right, x + 1); column++) {
        const own = before.pixels[row * before.stride + column * 3 + colour] ?? 0;
        const now = after.pixels[row * after.stride + column * 3 + colour] ?? 0;
        one += own;
        other += now;
        least = Math.min(least, own, now);
        most = Math.max(most, own, now);
        count++;
      }
    if (Math.abs(one - other) / count > Math.max(LEAST_SHADE / 2, (most - least) / 7)) return false;
  }
  return true;
}

/** In squares: left, top, right and bottom, all of them part of it. */
type Area = readonly [number, number, number, number];

const around = (one: Area, other: Area): Area => [
  Math.min(one[0], other[0]),
  Math.min(one[1], other[1]),
  Math.max(one[2], other[2]),
  Math.max(one[3], other[3]),
];

/** Squares near one another make one thing. */
function thingsIn(differs: Uint8Array, columns: number, rows: number): Area[] {
  const left = differs.slice();
  const things: Area[] = [];
  for (let start = 0; start < left.length; start++) {
    if (left[start] === 0) continue;
    left[start] = 0;
    const open = [start];
    let area: Area | undefined;
    for (let at = open.pop(); at !== undefined; at = open.pop()) {
      const [column, row] = [at % columns, Math.floor(at / columns)];
      const own: Area = [column, row, column, row];
      area = area === undefined ? own : around(area, own);
      for (let y = Math.max(0, row - NEAR); y <= Math.min(rows - 1, row + NEAR); y++)
        for (let x = Math.max(0, column - NEAR); x <= Math.min(columns - 1, column + NEAR); x++) {
          const next = y * columns + x;
          if (left[next] === 0) continue;
          left[next] = 0;
          open.push(next);
        }
    }
    if (area !== undefined) things.push(area);
  }
  return things;
}
