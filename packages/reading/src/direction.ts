import type { Box } from './letter.ts';

/** The way in which text runs. */
export type Direction = 'ltr' | 'rtl';

const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const LETTER = /\p{L}/u;
/** Marks that say a direction. Whoever takes the text gets the direction by itself. */
const DIRECTION_SIGNS = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/u;
/** Shapes of Arabic letters, and pairs as one sign, instead of the letters that people type. */
const SHAPES = /[\uFB50-\uFDFF\uFE70-\uFEFC]/u;

/** Whether what is written can have this direction, and is written as it is typed. */
export function directionProblem({
  text,
  direction,
}: {
  readonly text: string;
  readonly direction: Direction;
}): string | undefined {
  if (DIRECTION_SIGNS.test(text)) return 'a sign for the direction';
  if (SHAPES.test(text)) return 'shapes instead of letters';
  const letters = Array.from(text).filter((letter) => LETTER.test(letter));
  if (letters.length === 0) return undefined;
  const isRtl = letters.some((letter) => RTL.test(letter));
  const isLtr = letters.some((letter) => !RTL.test(letter));
  if (direction === 'rtl' ? !isRtl : !isLtr) return 'direction';
  return undefined;
}

export const isBox = ([left, top, right, bottom]: Box): boolean =>
  [left, top, right, bottom].every(Number.isFinite) && left <= right && top <= bottom;
