import type * as mupdf from 'mupdf';
import type { ShareBox } from '../engine.ts';
import { seenLetters, type SeenLetter } from './seen.ts';

/** A letter in the band of a line: how far along it, and how far across. */
export interface Standing {
  readonly letter: string;
  readonly along: number;
  readonly height: number;
}

/** What a page has to show where a line was changed: all of it in the units of the page. */
export interface PromisedLine {
  readonly turn: number;
  readonly across: number;
  readonly size: number;
  /** Around the old line and the new one. */
  readonly from: number;
  readonly to: number;
  readonly text: string;
  /** What else stood there, such as a row of dots after it. It has to be there still. */
  readonly beside: readonly Standing[];
}

/** Shares of the size: how far from the line its letters can stand, and how near two are one. */
const [ACROSS, ALONG, TWICE, TIE] = [0.75, 0.1, 0.12, 0.03];
/** In the units of the page: saving a file rounds. */
const SAME_PLACE = 0.05;

export function lettersAt(
  seen: readonly SeenLetter[],
  { turn, across, size, from, to }: Omit<PromisedLine, 'text' | 'beside'>,
): Standing[] {
  const angle = (turn * Math.PI) / 180;
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  return seen
    .map(({ letter, x, y }) => ({ letter, along: x * ux + y * uy, height: y * ux - x * uy }))
    .filter(
      ({ letter, along, height }) =>
        letter.trim() !== '' &&
        Math.abs(height - across) < size * ACROSS &&
        along > from - size * ALONG &&
        along < to + size * ALONG,
    )
    .sort((a, b) => a.along - b.along);
}

/**
 * Whether the engine reads the new line at its place, and nothing else there. So a letter of the old line
 * that stayed is found, and one of the new line that is missing or says something else.
 */
export function saysLine(mu: typeof mupdf, page: mupdf.PDFPage, line: PromisedLine): boolean {
  const { size, text, beside } = line;
  const own = lettersAt(seenLetters(mu, page), line);
  for (const other of beside) {
    const at = own.findIndex((one) => one.letter === other.letter && isNear(one, other, size));
    if (at < 0) return false;
    own.splice(at, 1);
  }
  // A text that is drawn twice to look bold is one.
  const once = own.filter(
    (one, at) =>
      !own
        .slice(Math.max(0, at - 6), at)
        .some(
          (other) =>
            other.letter === one.letter &&
            Math.hypot(other.along - one.along, other.height - one.height) < size * TWICE,
        ),
  );
  return reads(once, text.replaceAll(' ', ''), size * TIE);
}

const isNear = (one: Standing, other: Standing, size: number) =>
  Math.hypot(one.along - other.along, one.height - other.height) < size * TIE;

/** The letters of a sign that is two of them, such as "\uFB01", can stand at the place of the next one. */
function reads(letters: readonly Standing[], text: string, tie: number): boolean {
  const left = [...letters];
  for (const letter of text) {
    const [first] = left;
    if (first === undefined) return false;
    const at = left.findIndex((one) => one.letter === letter && one.along - first.along < tie);
    if (at < 0) return false;
    left.splice(at, 1);
  }
  return left.length === 0;
}

/**
 * Whether two pages have the same letters at the place of a line. For a page on which something else was put
 * over the line later, by the same person: the copy had the line right before that.
 */
export function readsAlike(
  mu: typeof mupdf,
  drawn: mupdf.PDFPage,
  finished: mupdf.PDFPage,
  line: PromisedLine,
  /** Letters may be gone from the finished page since, but none may have come. */
  mayLack = false,
): boolean {
  const [before, after] = [drawn, finished].map((page) =>
    lettersAt(seenLetters(mu, page), line),
  ) as [Standing[], Standing[]];
  const areAmong = (some: readonly Standing[], all: readonly Standing[]) =>
    some.every((one) =>
      all.some(
        ({ letter, along, height }) =>
          letter === one.letter && Math.hypot(along - one.along, height - one.height) < SAME_PLACE,
      ),
    );
  return mayLack
    ? after.length <= before.length && areAmong(after, before)
    : before.length === after.length && areAmong(before, after);
}

/** A pixel that differs by this much is not the same. */
const SAME = 6;

/** Whether two pages look the same everywhere but in these places. */
export function looksAlike(
  mu: typeof mupdf,
  before: mupdf.PDFPage,
  after: mupdf.PDFPage,
  but: readonly ShareBox[] = [],
): boolean {
  return isSameLook(lookOf(mu, before), lookOf(mu, after), but);
}

/** A page as it is seen, one pixel for a point. The pixels are a copy, since drawing moves the memory. */
export interface Look {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray;
}

/** Of a page that is larger than a poster, fewer pixels are enough. */
const LONGEST_SIDE = 2000;

export function lookOf(mu: typeof mupdf, page: mupdf.PDFPage): Look {
  const [x0, y0, x1, y1] = page.getBounds();
  const scale = Math.min(1, LONGEST_SIDE / Math.max(x1 - x0, y1 - y0));
  const pixmap = page.toPixmap(mu.Matrix.scale(scale, scale), mu.ColorSpace.DeviceRGB, false, true);
  try {
    const [width, height, stride] = [pixmap.getWidth(), pixmap.getHeight(), pixmap.getStride()];
    if (stride !== width * 3) throw new Error('A row has something else beside its pixels');
    return { width, height, pixels: pixmap.getPixels().slice() };
  } finally {
    pixmap.destroy();
  }
}

export function isSameLook(one: Look, other: Look, but: readonly ShareBox[]): boolean {
  if (one.width !== other.width || one.height !== other.height) return false;
  const isLeftOut = new Uint8Array(one.width * one.height);
  for (const { x, y, width, height } of but) {
    const [left, right] = [x * one.width - 1, (x + width) * one.width + 1];
    const [top, bottom] = [y * one.height - 1, (y + height) * one.height + 1];
    for (let row = Math.max(0, Math.floor(top)); row < Math.min(one.height, bottom); row++)
      isLeftOut.fill(
        1,
        row * one.width + Math.max(0, Math.floor(left)),
        row * one.width + Math.min(one.width, Math.ceil(right)),
      );
  }
  return isSame(one, other, isLeftOut);
}

function isSame(one: Look, other: Look, isLeftOut: Uint8Array): boolean {
  for (let y = 0; y < one.height; y++)
    for (let x = 0; x < one.width; x++) {
      if (isLeftOut[y * one.width + x] === 1) continue;
      for (let colour = 0; colour < 3; colour++) {
        const a = one.pixels[(y * one.width + x) * 3 + colour] ?? 0;
        const b = other.pixels[(y * one.width + x) * 3 + colour] ?? 0;
        if (Math.abs(a - b) > SAME) return false;
      }
    }
  return true;
}
