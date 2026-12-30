import { UNREAD_LIMIT, type RecognisedLine, type RecognisedPage } from '../recognised.ts';

/** A line that was read from a picture, with its size as the ink of its words says it. */
export interface MeasuredLine {
  readonly line: RecognisedLine;
  readonly size: number;
  /** That of each word, for the words that have a height that says anything. */
  readonly wordSizes: readonly number[];
  /** Of its letters. */
  readonly count: number;
}

/** A line with fewer letters than this says less of its size. */
export const FEW = 15;
const LARGER = 1.18;
const LARGER_IF_SHORT = 1.25;
/** Of the words of a line, three in four are larger than the text by this. */
const WORDS_LARGER = 1.08;
/** Letters of a page that say how large its own text is. */
const ENOUGH = 200;
/** Where half of the lines are further than this from the size of the text, sizes say nothing. */
const MOST_SCATTER = 0.08;
/** What the engine says of the worst word of a heading, at least. */
const LEAST_SURE = 0.5;
const MOST_LINES = 3;
/** From the line above to a heading, in sizes of the heading. */
const ROOM = 1.5;

/**
 * The lines of a page that are surely headings. One that is missed stays a paragraph, and a wrong one is
 * large, bold and in the navigation of Word, so in doubt it is none (docs/tools/scan-to-word.md).
 */
export function headingsOf(
  page: RecognisedPage,
  lines: readonly MeasuredLine[],
  bodyOfFile: (line: RecognisedLine) => number,
): ReadonlySet<RecognisedLine> {
  if (page.unread > UNREAD_LIMIT) return new Set();
  const bodies = new Map(
    (['ltr', 'rtl'] as const).map((direction) => {
      const own = lines.filter(({ line }) => line.direction === direction);
      const count = own.reduce((sum, one) => sum + one.count, 0);
      return [direction, count < ENOUGH ? 0 : (usualOf(own) ?? 0)];
    }),
  );
  /** How many times as large as the text of its page, or of the file, whichever is larger. */
  const shareOf = (line: RecognisedLine, size: number) =>
    size / Math.max(bodyOfFile(line), bodies.get(line.direction) ?? 0);
  const scatter = medianOf(
    lines
      .filter(({ count }) => count >= FEW)
      .map(({ line, size }) => Math.abs(shareOf(line, size) - 1)),
  );
  if (scatter !== undefined && scatter > MOST_SCATTER) return new Set();

  const isLarge = ({ line, size, wordSizes, count }: MeasuredLine) => {
    const small = wordSizes.toSorted((a, b) => a - b)[Math.floor((wordSizes.length - 1) / 4)];
    return (
      shareOf(line, size) >= (count < FEW ? LARGER_IF_SHORT : LARGER) &&
      shareOf(line, small ?? 0) >= WORDS_LARGER
    );
  };
  const groups: MeasuredLine[][] = [];
  let last: MeasuredLine | undefined;
  for (const one of lines) {
    const goesOn = last !== undefined && isLarge(last) && isNextOf(one, last);
    if (isLarge(one)) {
      if (goesOn) groups.at(-1)?.push(one);
      else groups.push([one]);
    }
    last = one;
  }
  return new Set(
    groups
      .filter((group) => isHeading(group, page.lines))
      .flatMap((group) => group.map(({ line }) => line)),
  );
}

const isNextOf = (one: MeasuredLine, last: MeasuredLine) => {
  const step = one.line.baseline - last.line.baseline;
  return one.line.direction === last.line.direction && step > 0 && step < one.size * 2;
};

function isHeading(group: readonly MeasuredLine[], lines: readonly RecognisedLine[]): boolean {
  const [first] = group;
  if (first === undefined || group.length > MOST_LINES) return false;
  const words = group.flatMap(({ line }) => line.words);
  return (
    words.every(({ confidence }) => confidence >= LEAST_SURE) &&
    // The letter over a part of a figure is large, too.
    words.some(({ text }) => /\p{L}{3}/u.test(text)) &&
    // One that begins with a small letter goes on with a sentence.
    !/^\P{L}*\p{Ll}/u.test(words.map(({ text }) => text).join(' ')) &&
    roomAbove(first.line, lines) >= first.size * ROOM
  );
}

/** From the nearest line above to this one. Two lines beside each other can differ by a hair. */
function roomAbove({ box, baseline }: RecognisedLine, lines: readonly RecognisedLine[]): number {
  const steps = lines
    .filter((other) => other.box[0] < box[2] && other.box[2] > box[0])
    .map((other) => baseline - other.baseline)
    .filter((step) => step > 2);
  return Math.min(...steps);
}

export function medianOf(values: readonly number[]): number | undefined {
  return values.toSorted((a, b) => a - b)[Math.floor((values.length - 1) / 2)];
}

/** That of the letter in the middle, when all are put in a row by their size. */
export function usualOf(all: readonly Pick<MeasuredLine, 'size' | 'count'>[]): number | undefined {
  const half = all.reduce((sum, { count }) => sum + count, 0) / 2;
  let sum = 0;
  return all
    .toSorted((one, other) => one.size - other.size)
    .find(({ count }) => (sum += count) >= half)?.size;
}
