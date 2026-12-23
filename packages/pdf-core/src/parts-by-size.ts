import type { OnProgress } from './engine.ts';

export interface SizedParts {
  /** The pages of each part, from 0. Every page is in one. */
  readonly parts: readonly (readonly number[])[];
  /** Pages that are over the limit alone. Each is a part of its own. */
  readonly tooLarge: readonly number[];
}

/** A trial never takes more than this many times the pages that are known to fit. */
const GROWTH = 8;
/** Guesses by weight before halving, for files whose pages weigh very differently. */
const GUESSES = 4;

/**
 * Cuts a file into parts of following pages, each as long as the limit allows. Pages share fonts
 * and pictures, so only making a part tells its size. "sizeOf" does that, and is asked seldom.
 */
export function partsBySize(
  pageCount: number,
  maxBytes: number,
  sizeOf: (firstPage: number, count: number) => number,
  onProgress?: OnProgress,
): SizedParts {
  const parts: number[][] = [];
  const tooLarge: number[] = [];
  let first = 0;
  // Parts next to each other are often of a kind, so each starts from the length of the last.
  let guess = 1;
  while (first < pageCount) {
    /** The most pages known to fit, and the fewest known not to. */
    let fits = 0;
    let over = pageCount - first + 1;
    for (let tries = 0; over - fits > 1; tries++) {
      const count = Math.min(Math.max(guess, fits + 1), over - 1);
      const bytes = sizeOf(first, count);
      if (bytes <= maxBytes) fits = count;
      else over = count;
      guess =
        tries < GUESSES
          ? Math.min(Math.floor((count * maxBytes) / bytes), Math.max(fits, 1) * GROWTH)
          : Math.floor((fits + over) / 2);
    }
    if (fits === 0) tooLarge.push(first);
    const length = Math.max(fits, 1);
    parts.push(Array.from({ length }, (_, index) => first + index));
    first += length;
    guess = length;
    onProgress?.(first / pageCount);
  }
  return { parts, tooLarge };
}
