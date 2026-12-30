/** A line or a block as the engine finds it, before it reads: its place in dots, and what it takes it for. */
export interface FoundLine {
  readonly box: readonly [left: number, top: number, right: number, bottom: number];
  /** As in the engine's list of blocks. */
  readonly kind: number;
}

/** Of the engine's list: text of any sort, print that runs up or down, and rules that stand upright. */
const TEXT = new Set([1, 2, 3, 4, 5, 6, 8]);
export const isText = (kind: number): boolean => TEXT.has(kind);
const UPRIGHT_TEXT = 7;
const UPRIGHT_RULE = 13;

/** In shares of the width of the text. Less is a speck, or the number of a line. */
const NARROWEST = 0.08;
/** A line that reaches from one side to the other. */
const WHOLE = 0.8;
/** A line of a few words. Where these are many, the page is a list, and no block of text. */
const SHORT = 0.4;
const MOST_SHORT = 0.4;
/** The two halves of a verse are about as long as each other. */
const MOST_UNEQUAL = 0.15;
/** So many verses follow each other at most before a whole line comes. */
const MOST_VERSES = 10;

interface Row {
  readonly parts: FoundLine['box'][];
}

/**
 * Whether the text of a page is one column. Then the engine reads it line by line, which it does better than
 * finding blocks by itself: that costs dots of letters, and takes every half of a verse for a column
 * (docs/tools/recognition.md, "One column or several"). Where anything speaks for columns or a table, it is not.
 */
export function isOneColumn(found: readonly FoundLine[]): boolean {
  if (found.some(({ kind }) => kind === UPRIGHT_TEXT || kind === UPRIGHT_RULE)) return false;
  const boxes = found.flatMap(({ kind, box }) => (isText(kind) ? [box] : []));
  if (boxes.length === 0) return false;
  const left = Math.min(...boxes.map((box) => box[0]));
  const width = Math.max(...boxes.map((box) => box[2])) - left;
  const wide = (box: FoundLine['box']) => (box[2] - box[0]) / width;
  const rows = rowsOf(boxes.filter((box) => wide(box) >= NARROWEST));
  const isWhole = ({ parts: [only, ...others] }: Row) =>
    only !== undefined && others.length === 0 && wide(only) >= WHOLE;
  const isVerse = ({ parts }: Row) => {
    const [one, other] = parts;
    if (one === undefined || other === undefined || parts.length > 2) return false;
    return Math.abs(wide(one) - wide(other)) <= MOST_UNEQUAL && wide(one) + wide(other) >= WHOLE;
  };

  const besides = rows.filter(({ parts }) => parts.length > 1);
  if (besides.length === 0) {
    const short = rows.filter(({ parts }) => parts.every((part) => wide(part) < SHORT));
    return short.length <= MOST_SHORT * rows.length;
  }
  // Columns stand beside each other all the way down. Verses stand between whole lines.
  let [groups, verses, longest] = [0, 0, 0];
  for (const row of rows) {
    if (isWhole(row)) verses = 0;
    else if (row.parts.length > 1) {
      if (verses === 0) groups++;
      verses++;
      longest = Math.max(longest, verses);
    }
  }
  return (
    groups > 1 && longest <= MOST_VERSES && besides.filter(isVerse).length > 0.7 * besides.length
  );
}

/** Lines that stand side by side, together. From the top. */
function rowsOf(boxes: readonly FoundLine['box'][]): Row[] {
  const rows: Row[] = [];
  for (const box of boxes.toSorted((a, b) => a[1] + a[3] - b[1] - b[3])) {
    const middle = (box[1] + box[3]) / 2;
    const last = rows.at(-1);
    const isBeside = last?.parts.some(
      ([left, top, right, bottom]) =>
        middle > top && middle < bottom && (right <= box[0] + 5 || box[2] <= left + 5),
    );
    if (last !== undefined && isBeside === true) last.parts.push(box);
    else rows.push({ parts: [box] });
  }
  return rows;
}
