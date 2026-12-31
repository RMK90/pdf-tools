import type { PlacedWord } from '@pdf-tools/pdf-core';
import { isRtlWord } from './search.ts';

/** A place between two letters of a word. */
export interface LetterSpot {
  /** Which word of the page, in reading order. */
  readonly word: number;
  readonly at: number;
}

/** A line below or above is further away than one beside, so that the columns of a page stay apart. */
const DOWN = 3;

const outside = (at: number, from: number, to: number) => Math.max(from - at, 0, at - to);

/** Where a selection goes that is pulled to this place on the page, which may be beside all text. */
export function nearestLetter(
  words: readonly PlacedWord[],
  x: number,
  y: number,
): LetterSpot | undefined {
  let best: { readonly word: number; readonly far: number } | undefined;
  for (const [word, { box }] of words.entries()) {
    const [left, top, right, bottom] = box;
    const far = outside(x, left, right) + outside(y, top, bottom) * DOWN;
    if (best === undefined || far < best.far) best = { word, far };
  }
  const found = best && words[best.word];
  if (best === undefined || found === undefined) return undefined;
  const { box, text } = found;
  const share = Math.min(1, Math.max(0, (x - box[0]) / Math.max(box[2] - box[0], 0.1)));
  const letters = isRtlWord(text) ? 1 - share : share;
  return { word: best.word, at: Math.round(letters * text.length) };
}
