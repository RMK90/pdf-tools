import type { RecognisedLine, RecognisedPage, RecognisedWord } from '../recognised.ts';
import { isMark } from '../script.ts';
import type { PageParts, StyledLetter } from './parts.ts';

/**
 * Text that was read from pictures, as letters with places, so that the rules for the letters of a PDF find
 * its headings, paragraphs and lists too (docs/tools/scan-to-word.md). What it knows better than those rules
 * goes with the letters: in which order they are read, and which of them are one word.
 */
export function partsOfRecognised(pages: readonly RecognisedPage[]): Map<number, PageParts> {
  const sizes = sizesOf(pages.flatMap(({ lines }) => lines));
  return new Map(
    pages.map(({ page, width, height, lines }) => {
      let word = 0;
      const letters = lines.flatMap((line) => {
        const size = sizes.get(line) ?? 0;
        const baseline = baselineOf(line, size);
        return line.words.flatMap((own) => lettersOf(own, word++, { size, baseline }));
      });
      return [
        page,
        {
          width,
          height,
          letters: apart(letters),
          rules: [],
          dots: [],
          pictures: [],
          hasFields: false,
        },
      ];
    }),
  );
}

/** What the engine takes the dot before an item for: it has no word for the dot itself. */
const DOTS = /^[*«»+·•°¢©®@=٠]$/u;

/**
 * Dots before items, where the engine read another sign. One alone can be meant, so at least two lines of
 * the page have one, each before a word.
 */
export const withDots = (pages: readonly RecognisedPage[]): RecognisedPage[] =>
  pages.map((page) => {
    const found = new Set(page.lines.filter(beginsWithDot));
    if (found.size < 2) return page;
    const lines = page.lines.map((line) => {
      const [first, ...others] = line.words;
      return first === undefined || !found.has(line)
        ? line
        : { ...line, words: [{ ...first, text: '•' }, ...others] };
    });
    return { ...page, lines };
  });

function beginsWithDot({ words: [first, second, ...others] }: RecognisedLine): boolean {
  if (first === undefined || second === undefined || !DOTS.test(first.text)) return false;
  const isQuotation = /[«»]/.test(first.text) && others.some(({ text }) => /[«»]/.test(text));
  return /^[^\p{L}\p{N}]?\p{L}/u.test(second.text) && !isQuotation;
}

/** The letters share the box of their word evenly. */
function lettersOf(
  { text, box: [left, top, right, bottom], direction }: RecognisedWord,
  word: number,
  { size, baseline }: Pick<StyledLetter, 'size' | 'baseline'>,
): StyledLetter[] {
  const letters = Array.from(text);
  const count = letters.filter((letter) => !isMark(letter)).length;
  // Boxes that are far too narrow would draw equal neighbours into one.
  const width = Math.max((right - left) / Math.max(count, 1), size * LEAST_WIDTH);
  let at = 0;
  return letters.map((letter, nth) => {
    if (nth > 0 && !isMark(letter)) at++;
    const from = direction === 'rtl' ? right - (at + 1) * width : left + at * width;
    return {
      text: letter,
      left: from,
      right: isMark(letter) ? from : from + width,
      top,
      bottom,
      baseline,
      size,
      turn: 0,
      isFirst: nth === 0,
      isBold: false,
      isItalic: false,
      colour: '000000',
      read: { word, letter: nth },
    };
  });
}
/** Of the size. Two equal letters closer than a tenth are one that was drawn twice, see "../lines.ts". */
const LEAST_WIDTH = 0.15;
const middleOf = ({ left, right }: StyledLetter) => (left + right) / 2;

/** Boxes of words can lie over each other. Every letter was read once, so equal ones are moved apart. */
function apart(letters: readonly StyledLetter[]): StyledLetter[] {
  const known = new Map<string, StyledLetter[]>();
  return letters.map((letter) => {
    const { text, size, baseline } = letter;
    const same = known.get(text) ?? [];
    known.set(text, same);
    const step = size * LEAST_WIDTH;
    let moved = letter;
    // The letters of a line are put in order by their middle, and compared by their left side.
    const isTaken = (other: StyledLetter) => {
      const [byLeft, byMiddle] = [moved.left - other.left, middleOf(moved) - middleOf(other)];
      const larger = Math.max(size, other.size);
      const isNear = Math.abs(byLeft) < larger * LEAST_WIDTH || byLeft * byMiddle < 0;
      return isNear && Math.abs(other.baseline - baseline) < larger / 2;
    };
    while (same.some(isTaken))
      moved = { ...moved, left: moved.left + step, right: moved.right + step };
    same.push(moved);
    return moved;
  });
}

/**
 * How far the ink of a word reaches above and below its line, as shares of the size, by the letters it has.
 * Fonts differ, but in one document most lines have the same.
 */
const UP: readonly (readonly [RegExp, number])[] = [
  [/[أآؤ]|\p{Lu}\p{M}/u, 0.88],
  [/[()[\]{}|/]/u, 0.75],
  [/[\p{Lu}bdfhijkl\p{Nd}الكطظإة]/u, 0.71],
  [/[tتثنقفخغذزضشي]/u, 0.62],
];
const DOWN: readonly (readonly [RegExp, number])[] = [
  [/[جحخعغ]$|[يىق]$/u, 0.3],
  [/[gjpqy()[\]{}|/]|[رزومنسشصضل]$|[روزإجيب]/u, 0.22],
  [/,/, 0.13],
];
const FLAT = { up: 0.52, down: 0 };
function reach(text: string) {
  // An accent stands on top of a capital.
  const parted = /\p{Script=Arabic}/u.test(text) ? text : text.normalize('NFD');
  return {
    up: UP.find(([letters]) => letters.test(parted))?.[1] ?? FLAT.up,
    down: DOWN.find(([letters]) => letters.test(parted))?.[1] ?? FLAT.down,
  };
}

/** A sign or a dash has no height that says anything. */
const isTelling = ({ text }: RecognisedWord) => /[\p{L}\p{Nd}]/u.test(text);

function medianOf(values: readonly number[]): number | undefined {
  return values.toSorted((a, b) => a - b)[Math.floor((values.length - 1) / 2)];
}

function sizeOf({ words, box }: RecognisedLine): number {
  const heights = words.filter(isTelling).map(({ text, box: [, top, , bottom] }) => {
    const { up, down } = reach(text);
    return (bottom - top) / (up + down);
  });
  return Math.max(medianOf(heights) ?? box[3] - box[1], 1);
}

/** The engine puts the line of some Arabic text too low, so the words are asked. */
function baselineOf({ words, baseline, box }: RecognisedLine, size: number): number {
  const found = medianOf(
    words
      .filter(isTelling)
      .map(({ text, box: [, , , bottom] }) => bottom - reach(text).down * size),
  );
  return Math.min(Math.max(found ?? baseline, box[1]), box[3]);
}

/**
 * The size of each line. It is measured from ink, so lines that are nearly as large as most are as large.
 * Arabic and Latin letters of one size differ in height, so each of the two is held against its own kind.
 */
function sizesOf(lines: readonly RecognisedLine[]): Map<RecognisedLine, number> {
  const measured = lines.map((line) => ({ line, size: sizeOf(line), count: countIn(line) }));
  const usual = usualOf(measured) ?? 11;
  const own = new Map(
    (['ltr', 'rtl'] as const).map((direction) => [
      direction,
      usualOf(measured.filter(({ line }) => line.direction === direction)) ?? usual,
    ]),
  );
  /** Sizes of headings, each with those that are nearly the same. */
  const larger: number[] = [];
  return new Map(
    measured
      .toSorted((one, other) => one.size - other.size)
      .map(({ line, size: found, count }) => {
        const share = found / (own.get(line.direction) ?? usual);
        const isLike =
          count < FEW ? share > 0.7 && share < 1.25 : share > SMALLER && share < LARGER;
        if (isLike) return [line, usual];
        const known = larger.find((one) => Math.abs(share / one - 1) < ALIKE);
        if (known === undefined) larger.push(share);
        return [line, usual * (known ?? share)];
      }),
  );
}
const SMALLER = 0.75;
const LARGER = 1.18;
/** A line with fewer letters than this says less of its size. */
const FEW = 15;
const ALIKE = 0.12;

interface Measured {
  readonly size: number;
  readonly count: number;
}
const countIn = ({ words }: RecognisedLine) =>
  words.reduce((sum, { text }) => sum + text.length, 0);

/** That of the letter in the middle, when all are put in a row by their size. */
function usualOf(all: readonly Measured[]): number | undefined {
  const half = all.reduce((sum, { count }) => sum + count, 0) / 2;
  let sum = 0;
  return all
    .toSorted((one, other) => one.size - other.size)
    .find(({ count }) => (sum += count) >= half)?.size;
}
