import type * as mupdf from 'mupdf';
import type { ShareBox } from '../engine.ts';
import { withLooks, type Look } from '../compare/pictures.ts';
import { seenLetters } from './seen.ts';

/** What a page has to show where a line was changed: all of it in the units of the page. */
export interface PromisedLine {
  readonly turn: number;
  readonly across: number;
  readonly size: number;
  /** Around the old line and the new one. */
  readonly from: number;
  readonly to: number;
  readonly text: string;
}

/** Shares of the size: how far from the line its letters can stand, and how near two are one. */
const [ACROSS, ALONG, TWICE] = [0.75, 0.1, 0.12];

/**
 * Whether the engine reads the new line at its place, and nothing else there. So a letter of the old line
 * that stayed is found, and one of the new line that is missing or says something else.
 */
export function saysLine(
  mu: typeof mupdf,
  page: mupdf.PDFPage,
  { turn, across, size, from, to, text }: PromisedLine,
): boolean {
  const angle = (turn * Math.PI) / 180;
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  const own = seenLetters(mu, page)
    .map(({ letter, x, y }) => ({ letter, along: x * ux + y * uy, height: y * ux - x * uy }))
    .filter(
      ({ letter, along, height }) =>
        letter.trim() !== '' &&
        Math.abs(height - across) < size * ACROSS &&
        along > from - size * ALONG &&
        along < to + size * ALONG,
    )
    .sort((a, b) => a.along - b.along);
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
  return once.map(({ letter }) => letter).join('') === text.replaceAll(' ', '');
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
  return withLooks(mu, [before, after], (one, other) => {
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
  });
}

function isSame(one: Look, other: Look, isLeftOut: Uint8Array): boolean {
  for (let y = 0; y < one.height; y++)
    for (let x = 0; x < one.width; x++) {
      if (isLeftOut[y * one.width + x] === 1) continue;
      for (let colour = 0; colour < 3; colour++) {
        const a = one.pixels[y * one.stride + x * 3 + colour] ?? 0;
        const b = other.pixels[y * other.stride + x * 3 + colour] ?? 0;
        if (Math.abs(a - b) > SAME) return false;
      }
    }
  return true;
}
