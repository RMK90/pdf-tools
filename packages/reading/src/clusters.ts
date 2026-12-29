import type { Letter } from './letter.ts';
import { isMark, kindOf, plainLetter } from './script.ts';

/** A letter with its marks, or letters that were drawn as one, like lam with alef. */
export interface Cluster {
  text: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
  readonly baseline: number;
  readonly size: number;
  /** The first of its letters. */
  readonly letter: Letter;
}

/** Shares of the size of the letters. */
const NARROW = 0.01;
const NEAR = 0.02;
const OTHER_LINE = 0.7;

/** Both letters of a pair like lam-alef are given a part of the room of their one shape. */
const isWithin = (last: Cluster, { left, right, size }: Letter) =>
  Math.abs(last.left - left) < size * NEAR ||
  (left > last.left && right < last.right + size * NEAR);

export function clustersOf(letters: readonly Letter[]): Cluster[] {
  const clusters: Cluster[] = [];
  const loose: { text: string; letter: Letter }[] = [];
  let last: Cluster | undefined;
  for (const letter of letters) {
    // Some files give a mark after the line above its own.
    const isOtherLine =
      last !== undefined && Math.abs(last.baseline - letter.baseline) > letter.size * OTHER_LINE;
    if (letter.isFirst || isOtherLine) last = undefined;
    const text = plainLetter(letter.text);
    if (text === '') continue;
    const { left, right, top, bottom, baseline, size } = letter;
    const isBlank = text.trim() === '';
    if (last !== undefined && isMark(text)) last.text += text;
    else if ((isMark(text) || right - left < size * NARROW) && !isBlank) {
      // The second letter of a shape has no width of its own. In a file written in the order in
      // which it is seen, it comes before the first.
      if (last !== undefined && kindOf(text) !== 'rtl') last.text += text;
      else loose.push({ text, letter });
    } else if (
      last !== undefined &&
      !isBlank &&
      last.baseline === baseline &&
      isWithin(last, letter)
    ) {
      last.text += text;
      last.right = Math.max(last.right, right);
    } else {
      last = { text, left, right, top, bottom, baseline, size, letter };
      clusters.push(last);
    }
  }
  for (const one of loose) giveToOwner(clusters, one);
  return clusters;
}

function giveToOwner(
  clusters: readonly Cluster[],
  { text, letter: { left, baseline, size } }: { text: string; letter: Letter },
): void {
  const near = clusters.filter(
    (own) => Math.abs(own.baseline - baseline) < size * 0.2 && own.text.trim() !== '',
  );
  const distance = (own: Cluster) =>
    Math.min(Math.abs(own.right - left), Math.abs(own.left - left) + size * 0.05);
  const lam = isMark(text)
    ? undefined
    : near.find((own) => /^ل\p{M}*$/u.test(own.text) && Math.abs(own.right - left) < size * 0.05);
  const owner = lam ?? near.toSorted((one, other) => distance(one) - distance(other))[0];
  if (owner !== undefined) owner.text += text;
}
