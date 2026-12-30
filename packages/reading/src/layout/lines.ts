import type { Cluster } from '../clusters.ts';
import type { Box } from '../letter.ts';
import { isMostlyRtl, isRtlLine, type Part, type Row } from '../lines.ts';
import { withBracketsMeant, type OrderedPart } from '../order.ts';
import { kindOf } from '../script.ts';
import { partInOrder } from './numbers.ts';
import { around, boxOf, mostCommon, sizeKey, type StyledLetter } from './parts.ts';
import { rowsOf } from './spaces.ts';

/** A line of text in the order in which it is read. */
export interface Line {
  /** More than one if there is much room between them. */
  readonly cells: readonly LineCell[];
  readonly box: Box;
  /** The side from which its cells are read, and at which its paragraph begins. */
  readonly isRtl: boolean;
  /** Of most of its letters. */
  readonly size: number;
  readonly isBold: boolean;
  readonly baseline: number;
  /** A row of a table that stays text: its cells are parted by tabs. */
  readonly hasTabs?: boolean;
}
export interface LineCell {
  /** With a space between two words. */
  readonly letters: readonly Cluster[];
  readonly box: Box;
}

export const styleOf = (cluster: Cluster) => cluster.letter as StyledLetter;
export const isInk = ({ text }: Cluster): boolean => text.trim() !== '';

/** Rows that belong together, such as a column, and so are read from the same side. */
export interface RowGroup {
  readonly rows: readonly Row[];
  readonly isRtl: boolean;
}

/** The lines of each group. All groups of a page together, since they decide about brackets together. */
export function linesOf(groups: readonly RowGroup[]): Line[][] {
  const ordered = groups.map(({ rows, isRtl }) =>
    rows.map((parts) => {
      const cells = parts.map(
        (part) => asItWasRead(part) ?? partInOrder(part, isRtlLine(part, isRtl)),
      );
      return isRtl ? cells.reverse() : cells;
    }),
  );
  const parts = withBracketsMeant(ordered.flat(2));
  let at = 0;
  return ordered.map((lines, group) =>
    lines.map((cells) =>
      lineOf(parts.slice(at, (at += cells.length)).map(cellOf), groups[group]?.isRtl ?? false),
    ),
  );
}

/** Text that was read from a picture has its order already, and its words are known. */
function asItWasRead(part: Part): OrderedPart | undefined {
  const known = part.flatMap((one) => {
    const { read } = styleOf(one);
    return read === undefined || !isInk(one) ? [] : [{ one, read }];
  });
  if (known.length === 0) return undefined;
  known.sort((a, b) => a.read.word - b.read.word || a.read.letter - b.read.letter);
  const line = known.flatMap(({ one, read }, at) => {
    const before = known[at - 1]?.read.word ?? read.word;
    return before === read.word ? [one] : [{ ...one, text: ' ' }, one];
  });
  // Its brackets are the ones that are meant.
  return { line, isRtl: false };
}

export const cellOf = (letters: readonly Cluster[]): LineCell => ({
  letters,
  box: around(letters.map(boxOf)),
});

export function lineOf(cells: readonly LineCell[], isRtl: boolean): Line {
  const ink = cells.flatMap(({ letters }) => letters.filter(isInk));
  return {
    cells,
    box: around(cells.map(({ box }) => box)),
    isRtl,
    size: mostCommon(ink.map(({ size }) => sizeKey(size))) ?? 11,
    isBold: ink.every((one) => styleOf(one).isBold),
    baseline: mostCommon(ink.map(({ baseline }) => baseline)) ?? 0,
  };
}

/**
 * With the layout, a raised sign that a tag holds stands on the line of its word, however large it is. Without
 * that it is a row of its own, and would come before or after the word.
 */
export function withRaised(group: readonly Cluster[]): readonly Cluster[] {
  const ink = group.filter(isInk);
  if (ink[0] === undefined || styleOf(ink[0]).look === undefined) return group;
  const main = mostCommon(ink.map(({ size }) => sizeKey(size))) ?? 0;
  const lines = ink.filter(({ size }) => sizeKey(size) === main);
  return group.map((one) => {
    if (one.size > main * 0.9) return one;
    const own = lines.find(
      (other) =>
        Math.abs(other.baseline - one.baseline) < main * 0.6 &&
        Math.max(other.left - one.right, one.left - other.right) < main * 0.3,
    );
    return own === undefined ? one : { ...one, baseline: own.baseline };
  });
}

/** Rows of letters that belong to one block, whose own letters say from which side it is read. */
export const groupOf = (clusters: readonly Cluster[], isRtlPage: boolean): RowGroup => ({
  rows: rowsOf(clusters),
  isRtl: isRtlText(clusters, isRtlPage),
});

/** In letters. */
const LONG_WORD = 12;

/** A block goes with its page, unless its own letters clearly say otherwise. */
export function isRtlText(clusters: readonly Cluster[], isRtlPage: boolean): boolean {
  const has = { rtl: 0, ltr: 0 };
  let word = 0;
  for (const { text } of clusters) {
    const kind = kindOf(text);
    word = text.trim() === '' ? 0 : word + 1;
    // The address of a page is one word, however long it is.
    if (word <= LONG_WORD && (kind === 'rtl' || kind === 'ltr')) has[kind]++;
  }
  const all = has.rtl + has.ltr;
  return all === 0 ? isRtlPage : has.rtl / all > (isRtlPage ? 0.25 : 0.6);
}

export const isRtlPage = (clusters: readonly Cluster[]): boolean => isMostlyRtl([[clusters]]);

export const lettersIn = (line: Line): Cluster[] => line.cells.flatMap(({ letters }) => letters);

/** The first word of a line: what the line before may have had room for. */
export function firstWord(line: Line): readonly Cluster[] {
  const letters = line.cells[0]?.letters ?? [];
  const end = letters.findIndex((one) => !isInk(one));
  return end < 0 ? letters : letters.slice(0, end);
}
export const textIn = (letters: readonly Cluster[]): string =>
  letters.map(({ text }) => text).join('');
export const textOfLine = (line: Line): string =>
  line.cells.map(({ letters }) => textIn(letters)).join('\t');
/** The last signs of a line, which tell whether a sentence ends. */
export const endOfText = (line: Line): string =>
  textIn((line.cells.at(-1)?.letters ?? []).slice(-4)).trimEnd();

/** Places counted in the direction in which the line is read, so that a line always starts below its end. */
export const startOf = ({ box, isRtl }: Line): number => (isRtl ? -box[2] : box[0]);
export const endOf = ({ box, isRtl }: Line): number => (isRtl ? -box[0] : box[2]);
export const widthOf = ([left, , right]: Box): number => right - left;
