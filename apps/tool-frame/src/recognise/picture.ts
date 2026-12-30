/** Dots per inch at which pages are drawn. More helps small print in English, and hardly Arabic. */
export const DPI = 200;
/** An A2 page at 200 dpi. More takes too much memory at a time. */
const MOST_DOTS = 16_000_000;
/** The long side of A3, in points. Larger pages are mostly photos, whose dots were counted as points. */
const LARGEST_PAPER = 1191;

type PageSize = readonly [width: number, height: number];

/** For "renderPage", where 1 is 72 dots per inch. */
export const scaleFor = ([width, height]: PageSize): number =>
  Math.min(DPI / 72, Math.sqrt(MOST_DOTS / (width * height)));

/** Dots per inch of the paper that was scanned, which sizes in dots are measured against. */
export function dpiOf(drawn: { readonly width: number }, [width, height]: PageSize): number {
  const shown = (drawn.width / width) * 72;
  return shown * Math.max(1, Math.max(width, height) / LARGEST_PAPER);
}

/** A page in grey, one byte a dot, row by row without gaps. */
export interface Grey {
  readonly width: number;
  readonly height: number;
  readonly dots: Uint8Array<ArrayBuffer>;
}

/** Opaque RGBA, as the PDF engine draws a page. */
export interface Drawn {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

export function greyOf({ width, height, pixels }: Drawn): Grey {
  const dots = new Uint8Array(width * height);
  for (let at = 0, from = 0; at < dots.length; at++, from += 4)
    dots[at] =
      (299 * (pixels[from] ?? 0) + 587 * (pixels[from + 1] ?? 0) + 114 * (pixels[from + 2] ?? 0)) /
      1000;
  return { width, height, dots };
}

/** As a file that Tesseract can read, without packing anything: a line that says the size, then the dots. */
export function pgm({ width, height, dots }: Grey): Uint8Array<ArrayBuffer> {
  const head = new TextEncoder().encode(`P5\n${String(width)} ${String(height)}\n255\n`);
  const file = new Uint8Array(head.length + dots.length);
  file.set(head);
  file.set(dots, head.length);
  return file;
}

/** Of each of fewer places, which of the old ones it covers, and how much of the first and the last. */
const coverOf = (count: number, by: number) =>
  Array.from({ length: Math.ceil(count * by) }, (_, at) => {
    const [from, to] = [at / by, Math.min(count, (at + 1) / by)];
    const [first, last] = [Math.floor(from), Math.min(count, Math.ceil(to)) - 1];
    return { first, last, less: from - first, more: last + 1 - to, all: to - from };
  });

/** The same picture with fewer dots, each the mean of what it covers. "by" is less than 1. */
export function shrunk({ width, height, dots }: Grey, by: number): Grey {
  const [columns, rows] = [coverOf(width, by), coverOf(height, by)];
  const across = columns.length;
  const narrow = new Float32Array(across * height);
  for (let y = 0; y < height; y++)
    for (const [column, { first, last, less, more, all }] of columns.entries()) {
      const at = y * width;
      let sum = -less * (dots[at + first] ?? 0) - more * (dots[at + last] ?? 0);
      for (let x = first; x <= last; x++) sum += dots[at + x] ?? 0;
      narrow[y * across + column] = sum / all;
    }
  const small = new Uint8Array(across * rows.length);
  for (const [row, { first, last, less, more, all }] of rows.entries())
    for (let x = 0; x < across; x++) {
      const at = (y: number) => narrow[y * across + x] ?? 0;
      let sum = -less * at(first) - more * at(last);
      for (let y = first; y <= last; y++) sum += at(y);
      small[row * across + x] = Math.round(sum / all);
    }
  return { width: across, height: rows.length, dots: small };
}

/** Of each square, what `join` makes of it and of its neighbours up to two away. */
function smoothed(
  squares: Float32Array,
  across: number,
  join: (values: readonly number[]) => number,
): Float32Array {
  const down = squares.length / across;
  return squares.map((_, at) => {
    const [row, column] = [Math.floor(at / across), at % across];
    const near: number[] = [];
    for (let y = Math.max(0, row - 2); y <= Math.min(down - 1, row + 2); y++)
      for (let x = Math.max(0, column - 2); x <= Math.min(across - 1, column + 2); x++)
        near.push(squares[y * across + x] ?? 0);
    return join(near);
  });
}

/**
 * The same page with even light: each dot is held against the brightest dots around it, so that shadow and
 * grey paper become white. Only the light: no turning, no sharpening (docs/tools/recognition.md).
 */
export function evenLight({ width, height, dots }: Grey, dpi: number): Grey {
  // Squares of a twelfth of an inch: larger than a letter's stroke, smaller than a shadow.
  const side = Math.max(4, Math.round(dpi / 12));
  const [across, down] = [Math.ceil(width / side), Math.ceil(height / side)];
  const seen = new Uint32Array(256);
  const brightest = new Float32Array(across * down).map((_, square) => {
    const [top, left] = [Math.floor(square / across) * side, (square % across) * side];
    const [bottom, right] = [Math.min(height, top + side), Math.min(width, left + side)];
    seen.fill(0);
    for (let y = top; y < bottom; y++)
      for (let at = y * width + left; at < y * width + right; at++) {
        const value = dots[at] ?? 0;
        seen[value] = (seen[value] ?? 0) + 1;
      }
    // The brightest tenth: noise makes single dots brighter than the paper is.
    const enough = ((bottom - top) * (right - left)) / 10;
    let [value, above] = [255, 0];
    while (value > 0 && (above += seen[value] ?? 0) < enough) value--;
    return value;
  });
  // A square inside of a large letter is dark: take the brightest near it, then the mean, for no edges.
  const paper = smoothed(
    smoothed(brightest, across, (values) => Math.max(...values)),
    across,
    (values) => values.reduce((a, b) => a + b) / values.length,
  );

  const even = new Uint8Array(dots.length);
  /** For each dot of a row the square at its left, and how far it is on the way to the next. */
  const lefts = Uint32Array.from({ length: width }, (_, x) => Math.max(0, x / side - 0.5));
  const rights = lefts.map((column) => Math.min(across - 1, column + 1));
  const shares = Float32Array.from({ length: width }, (_, x) =>
    Math.max(0, x / side - 0.5 - (lefts[x] ?? 0)),
  );
  const light = new Float32Array(across);
  for (let y = 0; y < height; y++) {
    const v = Math.max(0, y / side - 0.5);
    const above = Math.min(down - 1, Math.floor(v));
    const below = Math.min(down - 1, above + 1);
    const share = v - above;
    for (let column = 0; column < across; column++)
      light[column] =
        (1 - share) * (paper[above * across + column] ?? 0) +
        share * (paper[below * across + column] ?? 0);
    for (let x = 0, at = y * width; x < width; x++, at++) {
      const a = shares[x] ?? 0;
      const own = (1 - a) * (light[lefts[x] ?? 0] ?? 0) + a * (light[rights[x] ?? 0] ?? 0);
      even[at] = Math.min(255, ((dots[at] ?? 0) * 255) / Math.max(20, own));
    }
  }
  return { width, height, dots: even };
}

/** Print that is paler than this after "evenLight" is made darker: nothing that looks for ink sees it. */
const PALE = 140;
/** What the middle of its ink becomes. */
const DARK = 30;
/** With more noise the dots are first made the mean of what is around them. */
const NOISY = 3;
/** So many times darker than the noise of the paper, a dot is print. */
const OVER_NOISE = 5;
/** What of the paper is darker than its middle by so many times the noise is white too. */
const CLEAN = 4;
/** Print that stands out less from the noise is left as it is: the engine would take noise for letters. */
const STANDS_OUT = 12;
/** Fewer squares of a twelfth of an inch are specks, no print. */
const LEAST_PRINT = 20;

/**
 * Pale grey print on grey paper: the engine finds no line of it, and all that looks for ink sees none. So
 * its ink becomes dark and its paper white. Undefined for a page whose print is dark enough, which is
 * nearly every one, and for one without print.
 */
export function darkened(even: Grey, dpi: number): Grey | undefined {
  const seen = inkOf(even, dpi);
  const picture = seen.noise > NOISY ? softened(even) : even;
  const { paper, noise, ink, print } = picture === even ? seen : inkOf(picture, dpi);
  if (print < LEAST_PRINT || ink < PALE || paper - ink < STANDS_OUT * noise) return undefined;
  const by = (255 - DARK) / (paper - CLEAN * noise - ink);
  const levels = Uint8Array.from({ length: 256 }, (_, value) =>
    Math.min(255, Math.max(0, DARK + (value - ink) * by)),
  );
  return { ...picture, dots: picture.dots.map((value) => levels[value] ?? 255) };
}

/** How dark the print of an even page is, how bright its paper, and how rough. */
function inkOf({ width, height, dots }: Grey, dpi: number) {
  const side = Math.max(4, Math.round(dpi / 12));
  const squares: { darkest: number; mean: number; rough: number }[] = [];
  for (let top = 0; top + side <= height; top += side)
    for (let left = 0; left + side <= width; left += side) {
      let [darkest, sum, steps] = [255, 0, 0];
      for (let y = top; y < top + side; y++)
        for (let at = y * width + left; at < y * width + left + side; at++) {
          const value = dots[at] ?? 255;
          if (value < darkest) darkest = value;
          sum += value;
          steps += Math.abs(value - (dots[at + 1] ?? value));
        }
      squares.push({ darkest, mean: sum / side ** 2, rough: steps / side ** 2 });
    }
  const middle = (values: readonly number[]) =>
    values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 255;
  const paper = middle(squares.map(({ mean }) => mean));
  const noise = middle(squares.map(({ rough }) => rough));
  const print = squares.filter(({ darkest }) => darkest < paper - 15 - OVER_NOISE * noise);
  return { paper, noise, print: print.length, ink: middle(print.map(({ darkest }) => darkest)) };
}

/** Each dot the mean of itself and the eight around it, the nearer ones counting for more. */
function softened({ width, height, dots }: Grey): Grey {
  const across = new Uint16Array(dots.length);
  for (let y = 0; y < height; y++)
    for (let x = 0, at = y * width; x < width; x++, at++) {
      const own = dots[at] ?? 0;
      const [before, after] = [x > 0 ? dots[at - 1] : own, x < width - 1 ? dots[at + 1] : own];
      across[at] = (before ?? own) + 2 * own + (after ?? own);
    }
  const soft = new Uint8Array(dots.length);
  for (let at = 0; at < dots.length; at++) {
    const own = across[at] ?? 0;
    soft[at] = ((across[at - width] ?? own) + 2 * own + (across[at + width] ?? own)) / 16;
  }
  return { width, height, dots: soft };
}
