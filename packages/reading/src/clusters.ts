import type { Letter } from './letter.ts';
import { withOwnWidths } from './even-widths.ts';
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
const BESIDE = 0.2;
const OFF_LINE = 0.4;

/** Both letters of a pair like lam-alef are given a part of the room of their one shape. */
const isWithin = (last: Cluster, { left, right, size }: Letter) =>
  Math.abs(last.left - left) < size * NEAR ||
  (left > last.left && right < last.right + size * NEAR);

const [SOFT_HYPHEN, NAMELESS] = ['\u00AD', '\uFFFD'];
/** A sign this many times as wide as high is the room of a tab, and no letter. */
const TAB = 2;

/**
 * What a letter shows. A soft hyphen is seen only where a word is parted, and there the file gives it a width.
 * Some text layers of scans hold tabs, which the engine has no name for.
 */
function seenIn({ text, left, right, top, bottom, size }: Letter): string {
  if (text === SOFT_HYPHEN && right - left > size * NARROW) return '-';
  if (text === NAMELESS && right - left > (bottom - top) * TAB) return ' ';
  return plainLetter(text);
}

/**
 * A Latin letter over a space that takes no room is a letter, and the room says whether a word ends there. In
 * Arabic, and beside words of another size that nobody sees, such a space is right.
 */
const isOverSpace = (last: Cluster, { text, size }: Letter) =>
  last.text.trim() === '' && last.size === size && kindOf(text) === 'ltr';

export function clustersOf(letters: readonly Letter[]): Cluster[] {
  const clusters: Cluster[] = [];
  const loose: { text: string; letter: Letter }[] = [];
  let last: Cluster | undefined;
  for (const letter of withOwnWidths(letters)) {
    // Some files give a mark after the line above its own.
    const isOtherLine =
      last !== undefined && Math.abs(last.baseline - letter.baseline) > letter.size * OTHER_LINE;
    if (letter.isFirst || isOtherLine) last = undefined;
    const text = seenIn(letter);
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
      !isOverSpace(last, letter) &&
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
  nameCommas(clusters);
  return clusters;
}

const LOW_MARK = '\u201A';

/**
 * Some fonts with Arabic digits draw the comma of a number and name it a low quotation mark, which looks the
 * same. Between two digits it is what the page shows, a comma: that one keeps a number in one piece, here and
 * in every program that shows the text from the right.
 */
function nameCommas(clusters: readonly Cluster[]): void {
  for (const one of clusters) {
    if (one.text !== LOW_MARK) continue;
    const near = one.size * BESIDE;
    // By their places: a file can give the digits in any order, with spaces of the engine among them.
    const digits = clusters.filter(
      ({ text, baseline }) =>
        kindOf(text) === 'number' && Math.abs(baseline - one.baseline) < one.size * NEAR,
    );
    const isInNumber =
      digits.some(({ left, right }) => left < one.left && Math.abs(one.left - right) < near) &&
      digits.some(({ left, right }) => right > one.right && Math.abs(left - one.right) < near);
    if (isInNumber) one.text = ',';
  }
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
  else if (!isMark(text)) giveToShapeAround(clusters, text, { left, baseline, size });
}

/**
 * Some fonts draw the end of "في" as one shape, and name its last letter with the dots under it. Dots that
 * stand further off can have the name of any letter that has such dots, so those are left out.
 */
function giveToShapeAround(
  clusters: readonly Cluster[],
  text: string,
  { left, baseline, size }: Pick<Letter, 'left' | 'baseline' | 'size'>,
): void {
  const owner = clusters.find(
    (own) =>
      own.text.trim() !== '' &&
      Math.abs(own.baseline - baseline) < size * OFF_LINE &&
      left > own.left - size * NEAR &&
      left < own.right + size * NEAR,
  );
  if (owner === undefined) return;
  // Under a yeh without dots, these are its own.
  owner.text = text === 'ي' ? owner.text.replace(/ى?$/, text) : owner.text + text;
}
