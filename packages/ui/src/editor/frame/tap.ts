/** Two taps of a finger at one place, which make a page larger there, and as it was again. */

interface Tap {
  readonly x: number;
  readonly y: number;
  /** In ms. */
  readonly when: number;
}

/** In ms and in pixels: what is still the same tap, and what is a second one at the same place. */
const [SHORT, SOON, NEAR, STILL] = [250, 320, 32, 10];

export const isTap = (down: Tap, up: Tap): boolean =>
  up.when - down.when < SHORT && Math.hypot(up.x - down.x, up.y - down.y) < STILL;

export const isSecond = (first: Tap | undefined, second: Tap): boolean =>
  first !== undefined &&
  second.when - first.when < SOON &&
  Math.hypot(second.x - first.x, second.y - first.y) < NEAR;

/** A word and where it stands across the page, as shares of its width. */
interface Across {
  readonly from: number;
  readonly to: number;
  readonly top: number;
  readonly bottom: number;
}

/** Of the width of a page: how near two words of one column are, and the least that a column is taken for. */
const [GAP, LEAST] = [0.025, 0.3];

/**
 * The column of text at a place: from there it grows over every word that is near in the same lines. Without words
 * there, the half of the page around the place.
 */
export function columnAt(
  words: readonly Across[],
  x: number,
  y: number,
): { readonly from: number; readonly to: number } {
  const near = words.filter(({ top, bottom }) => bottom > y - 0.12 && top < y + 0.12);
  let [from, to] = [x, x];
  for (let grows = true; grows;) {
    grows = false;
    for (const word of near) {
      if (word.from > to + GAP || word.to < from - GAP) continue;
      if (word.from >= from && word.to <= to) continue;
      [from, to] = [Math.min(from, word.from), Math.max(to, word.to)];
      grows = true;
    }
  }
  const missing = Math.max(0, LEAST - (to - from)) / 2;
  const start = Math.max(0, Math.min(from - missing, 1 - LEAST));
  return { from: start, to: Math.min(1, Math.max(to + missing, start + LEAST)) };
}
