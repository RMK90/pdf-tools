import type { FoundLine } from './layout.ts';
import { typedText } from './page.ts';
import type { RawLine, RawWord } from './tesseract.ts';

type Box = FoundLine['box'];

/** In heights of a line: how far two boxes of the same line are apart at most, along it and across it. */
const [ALONG, ACROSS] = [0.5, 0.12];
/** From 0 to 100: how much surer the second reading of a line has to be. */
const SURER = 5;
/** Where the first reading has nothing, the second one is sure of what it says, or it is noise. */
const SURE = 60;

/**
 * The engine finds the lines of a page in two ways, and each cuts a few of them wrong: a heading with wide
 * gaps, a line under a rule. It reads what is cut alike alike. So only these lines are read a second time,
 * each by itself: those that are cut in one way and not in the other.
 */
export function cutOtherwise(lines: readonly FoundLine[], others: readonly FoundLine[]): Box[] {
  return lines.flatMap(({ box }) => {
    const tall = box[3] - box[1];
    const isBeside = lines.some(
      ({ box: other }) =>
        other !== box && middle(box) > other[1] && middle(box) < other[3] && !meets(box, other),
    );
    const isSame = others.some(({ box: other }) =>
      box.every(
        (side, at) =>
          Math.abs(side - (other[at] ?? 0)) <= (at % 2 === 0 ? ALONG : ACROSS) * tall + 1,
      ),
    );
    // The halves of a verse, which one way takes for one line, and rightly.
    return isBeside || isSame ? [] : [box];
  });
}

/** A page has few of them. Where there are more, it is dirt, or a picture. */
const MOST_LEFT_OUT = 6;

/**
 * The engine leaves out a line of one short word, such as the end of a paragraph. Asked for text that is
 * scattered over the page it finds it, with much that is none. So of "all" that it finds then, only what
 * stands where a line of "lines" could go on: under or above one, and beginning where that one does.
 */
export function leftOut(all: readonly FoundLine[], lines: readonly FoundLine[]): Box[] {
  const found = all.flatMap(({ box }): Box[] => {
    const [left, top, right, bottom] = box;
    const isThere = lines.some(
      ({ box: other }) =>
        meets(box, other) && Math.min(bottom, other[3]) - Math.max(top, other[1]) > 0,
    );
    if (isThere) return [];
    const next = lines.find(({ box: other }) => {
      const tall = other[3] - other[1];
      const gap = Math.max(top - other[3], other[1] - bottom);
      const isInLine =
        Math.abs(right - other[2]) < 0.5 * tall || Math.abs(left - other[0]) < 0.5 * tall;
      const [high, wide] = [bottom - top, right - left];
      return isInLine && gap < 1.2 * tall && high > 0.45 * tall && high < 1.4 * tall && wide > high;
    });
    if (next === undefined) return [];
    // The box may leave out dots above and below, and without paper around it the engine reads worse.
    const tall = next.box[3] - next.box[1];
    const more = Math.max(0, Math.round((1.35 * tall - (bottom - top)) / 2));
    const above = Math.max(0, ...lines.map((one) => one.box[3]).filter((y) => y <= top));
    const below = Math.min(Infinity, ...lines.map((one) => one.box[1]).filter((y) => y >= bottom));
    // The full stop stands at the left, and is no part of the word that was found.
    const start = Math.max(0, left - Math.round(0.2 * tall));
    return [[start, Math.max(above, top - more), right, Math.min(below, bottom + more)]];
  });
  return found.length > MOST_LEFT_OUT ? [] : found;
}

const middle = (box: Box) => (box[1] + box[3]) / 2;
const meets = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0];

/** From 0 to 100. A number that the engine is so sure of must be in a second reading too. */
const SURE_NUMBER = 85;

/** How many lines are read again at most because the engine doubts them, and from which doubt on. */
const [MOST_DOUBTED, DOUBTED] = [8, 80];

/** The places of the lines that the engine is least sure of. */
export function doubted(lines: readonly RawLine[], found: readonly FoundLine[]): Box[] {
  const words = lines.flatMap((line) => line.words);
  return found
    .map(({ box }) => ({ box, ...weighed(words.filter((word) => isIn(box, word))) }))
    .filter(({ letters, sure }) => letters > 0 && sure < DOUBTED)
    .toSorted((a, b) => a.sure - b.sure)
    .slice(0, MOST_DOUBTED)
    .map(({ box }) => box);
}

/** Whether the middle of a word is in a box. */
function isIn(box: Box, { bbox }: RawWord): boolean {
  const [x, y] = [(bbox.x0 + bbox.x1) / 2, (bbox.y0 + bbox.y1) / 2];
  return x > box[0] && x < box[2] && y > box[1] && y < box[3];
}

/** The lines of a page with the second reading of one place, where that is the surer one. */
export function withSurer(
  lines: readonly RawLine[],
  box: Box,
  again: readonly RawLine[],
): readonly RawLine[] {
  const isHere = (word: RawWord) => isIn(box, word);
  const [first, second] = [lines, again].map((all) =>
    all.flatMap(({ words }) => words.filter(isHere)),
  ) as [RawWord[], RawWord[]];
  const [before, after] = [weighed(first), weighed(second)];
  const isBetter =
    before.letters === 0
      ? after.letters > 1 && after.sure >= SURE
      : after.sure > before.sure + SURER &&
        after.letters >= 0.6 * before.letters &&
        digitsIn(second) >= digitsIn(first) &&
        sureNumbers(first).every((number) => numbersIn(second).has(number));
  if (!isBetter) return lines;
  const at = lines.findIndex(({ words }) => words.some(isHere));
  const isBelow = ({ baseline }: RawLine) => baseline.y0 > box[3];
  const place = at >= 0 ? at : lines.findIndex(isBelow);
  const left = lines.map((line) =>
    line.words.some(isHere) ? { ...line, words: line.words.filter((word) => !isHere(word)) } : line,
  );
  return left
    .toSpliced(place < 0 ? left.length : place, 0, ...again)
    .filter(({ words }) => words.length > 0);
}

const digitsIn = (words: readonly RawWord[]) =>
  words.reduce((sum, { text }) => sum + (text.match(/\p{Nd}/gu)?.length ?? 0), 0);

/** Without the signs beside them, which the engine reads one way or the other. */
const numberIn = ({ text }: RawWord) => /\p{Nd}(?:.*\p{Nd})?/u.exec(text)?.[0] ?? '';
const numbersIn = (words: readonly RawWord[]) => new Set(words.map(numberIn));
const sureNumbers = (words: readonly RawWord[]) =>
  words
    .filter(({ confidence }) => confidence >= SURE_NUMBER)
    .map(numberIn)
    .filter((number) => number !== '');

/** Longer words say more of how sure a line is. */
function weighed(words: readonly RawWord[]): { readonly letters: number; readonly sure: number } {
  let [letters, sum] = [0, 0];
  for (const { text, confidence } of words) {
    const { length } = typedText(text).replaceAll(/[^\p{L}\p{Nd}]/gu, '');
    letters += length;
    sum += length * confidence;
  }
  return { letters, sure: letters === 0 ? 0 : sum / letters };
}
