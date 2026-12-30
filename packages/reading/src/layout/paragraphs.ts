import type { Edges, TextDraft } from './drafts.ts';
import { labelOf } from './labels.ts';
import {
  endOf,
  endOfText,
  firstWord,
  isRtlText,
  lettersIn,
  startOf,
  styleOf,
  textIn,
  widthOf,
  type Line,
} from './lines.ts';
import { around, boxOf, mostCommon } from './parts.ts';
import { isPartedAt } from './parted.ts';
import { isPlacedText } from './runs.ts';
import type { Box } from '../letter.ts';

/** What ends a sentence, or an item of a list. */
const ENDS = /[.:;؛؟?!،,]["»”)\]]*$/u;
const ENDS_SENTENCE = /[.:;؛؟?!]["»”)\]]*$/u;

/** A row of dots that leads to the number of a page: an entry of a list of contents, however full its line is. */
export const isEntry = (text: string): boolean =>
  /(?:[.…]\s*){5}\p{Nd}{1,4}$/u.test(text.trimEnd());

export const edgesOf = (lines: readonly Line[]): Edges => [
  Math.min(...lines.map(startOf)),
  Math.max(...lines.map(endOf)),
];

/** Lines below one another. A new part begins where the next line stands higher, or beside: a new column. */
export function partsBelow(lines: readonly Line[]): Line[][] {
  const parts: Line[][] = [];
  let last: Line | undefined;
  for (const line of lines) {
    const isBelow =
      last !== undefined &&
      line.box[1] > last.box[1] - last.size / 2 &&
      line.box[0] < last.box[2] &&
      line.box[2] > last.box[0];
    if (isBelow) parts.at(-1)?.push(line);
    else parts.push([line]);
    last = line;
  }
  return parts;
}

/** The room between two lines of one paragraph: after a full line, since the next goes on with it. */
function stepOf(lines: readonly Line[], [start, end]: Edges): number {
  const steps = lines
    .flatMap((line, at) => {
      const before = lines[at - 1];
      if (before === undefined || end - endOf(before) >= (end - start) * 0.12) return [];
      const step = (line.baseline - before.baseline) / line.size;
      return step > 0.5 ? [step] : [];
    })
    .sort((a, b) => a - b);
  return Math.min(steps[Math.floor(steps.length / 4)] ?? 1.4, 2.6);
}

/** Lines that end at nearly the same place, before the end of the column: text beside a picture. */
function isWrapped(lines: readonly Line[], at: number): boolean {
  const range = (all: readonly number[]) => Math.max(...all) - Math.min(...all);
  return [at - 3, at - 2, at - 1].some((from) => {
    const some = lines.slice(Math.max(0, from), from + 3);
    return (
      from >= 0 &&
      some.length === 3 &&
      range(some.map(endOf)) < (some[0]?.size ?? 0) * 2.2 &&
      range(some.map(startOf)) < 2
    );
  });
}

/** A large first letter reaches down over the next lines. They begin beside it, and not further in. */
function besideInitials(lines: readonly Line[]): readonly Line[] {
  let initial: Box | undefined;
  return lines.map((line) => {
    const letters = line.cells[0]?.letters ?? [];
    const first = line.isRtl ? letters.at(-1) : letters[0];
    if (first !== undefined && first.bottom - first.top > line.size * 2.5) initial = boxOf(first);
    else if (
      initial !== undefined &&
      line.box[1] < initial[3] - 1 &&
      (line.isRtl ? initial[0] - line.box[2] : line.box[0] - initial[2]) < line.size
    )
      return {
        ...line,
        box: around([line.box, [initial[0], line.box[1], initial[2], line.box[3]]]),
      };
    return line;
  });
}

/** Lines of one column as paragraphs and items. */
export function paragraphsOf(all: readonly Line[], edges: Edges = edgesOf(all)): TextDraft[] {
  const lines = besideInitials(all);
  const [start, end] = edges;
  const step = stepOf(lines, edges);
  const drafts: TextDraft[] = [];
  let last: Line | undefined;
  for (const [at, line] of lines.entries()) {
    const current = drafts.at(-1);
    const label = isInitial(line, edges) ? undefined : labelOf(line);
    const goesOn =
      current !== undefined &&
      last !== undefined &&
      label === undefined &&
      line.hasTabs !== true &&
      last.hasTabs !== true &&
      belongs(line, last, { lines, at, start, end, step, current });
    if (goesOn) current.lines.push(line);
    else
      drafts.push({
        kind: 'text',
        lines: [line],
        ...(label === undefined ? {} : { label, leave: firstWord(line).length }),
        isFull: false,
        edges,
      });
    last = line;
  }
  for (const draft of drafts) draft.isFull = isFullAtEnd(draft);
  return drafts;
}

/**
 * Only with the layout: a name with an initial, in the middle of its column, as under the title of a paper,
 * is no item of a list.
 */
function isInitial(line: Line, [start, end]: Edges): boolean {
  if (!isPlacedText([line]) || !/^\p{Lu}\.$/u.test(textIn(firstWord(line)))) return false;
  const [before, after] = [startOf(line) - start, end - endOf(line)];
  return before > line.size && Math.abs(before - after) < line.size;
}

export function isFullAtEnd({ lines, edges }: TextDraft): boolean {
  const line = lines.at(-1);
  return line !== undefined && edges !== undefined && edges[1] - endOf(line) < line.size * 3;
}

interface Around {
  readonly lines: readonly Line[];
  readonly at: number;
  readonly start: number;
  readonly end: number;
  readonly step: number;
  readonly current: TextDraft;
}

/** Text that was read from a picture says of each line which way it runs. */
function isReadOtherWay(line: Line, last: Line): boolean {
  const [one, other] = [line, last].map((own) => {
    const letters = lettersIn(own);
    return letters.some((letter) => styleOf(letter).read !== undefined)
      ? isRtlText(letters, line.isRtl)
      : undefined;
  });
  return one !== undefined && other !== undefined && one !== other;
}

function belongs(
  line: Line,
  last: Line,
  { lines, at, start, end, step, current }: Around,
): boolean {
  if ((line.baseline - last.baseline) / line.size > step * 1.3) return false;
  if (isEntry(textIn((last.cells.at(-1)?.letters ?? []).slice(-16)))) return false;
  const needed = widthOf(around(firstWord(line).map(boxOf))) + last.size * 0.8;
  // In the middle of a sentence, a line may be short because text runs around a picture.
  const isShort =
    end - endOf(last) > needed && (ENDS.test(endOfText(last)) || !isWrapped(lines, at));
  if (line.isRtl !== last.isRtl && isShort) return false;
  if (isReadOtherWay(line, last)) return false;
  const isFirst = current.lines.length === 1;
  const isOther = Math.abs(line.size - last.size) > last.size * 0.12 || line.isBold !== last.isBold;
  if (isOther && (isShort || isFirst || line.isBold)) return false;
  const isCentred = (own: Line) =>
    Math.abs(startOf(own) - start - (end - endOf(own))) < own.size &&
    startOf(own) - start > own.size;
  // With the layout every line of a title keeps its look, and so is a paragraph of its own.
  if ((isShort || isCentred(line)) && hasOtherLook(line, last)) return false;
  if (isCentred(line) && (isCentred(last) || !isShort)) return true;
  if (isPartedAt(endOfText(last), textIn(firstWord(line)))) return true;
  const shift = startOf(line) - startOf(last);
  // The second line of an item stands under its text. The second of a paragraph may come out again.
  const isShifted = isFirst
    ? shift > line.size * 0.8 && current.label === undefined
    : Math.abs(shift) > line.size * 0.8;
  return !isShort && !isShifted;
}

function hasOtherLook(line: Line, last: Line): boolean {
  if (!isPlacedText([line]) || !isPlacedText([last])) return false;
  const fontOf = (own: Line) =>
    mostCommon(lettersIn(own).map((letter) => styleOf(letter).look?.font));
  return Math.abs(line.size - last.size) >= 0.5 || fontOf(line) !== fontOf(last);
}

/** Whether the text of one goes on in the other, in the next column or on the next page. */
export function goesOnIn(before: TextDraft, next: TextDraft): boolean {
  const [last, first] = [before.lines.at(-1), next.lines[0]];
  return (
    before.isFull &&
    next.label === undefined &&
    last !== undefined &&
    first !== undefined &&
    last.hasTabs !== true &&
    first.hasTabs !== true &&
    last.size === first.size &&
    last.isBold === first.isBold &&
    last.isRtl === first.isRtl &&
    /[\p{L}\p{N}]/u.test(textIn(firstWord(first))) &&
    !ENDS_SENTENCE.test(endOfText(last))
  );
}

/** How a paragraph stands between the edges of its column. */
export function alignOf(
  { lines, edges }: TextDraft,
  isRtl: boolean,
): 'start' | 'center' | 'end' | 'justify' {
  const [first] = lines;
  // Where a row of a table begins says nothing of its paragraph.
  if (first === undefined || first.hasTabs === true || edges === undefined) return 'start';
  // Measured from the side that the text begins at, which may not be that of its page.
  const [from, to] = first.isRtl === isRtl ? edges : [-edges[1], -edges[0]];
  // The rest can stand in the next column.
  const next = lines.findIndex(({ box }, at) => box[1] < (lines[at - 1]?.box[1] ?? -Infinity));
  const room = lines
    .slice(0, next < 0 ? undefined : next)
    .map(({ box: [left, , right] }): Edges =>
      isRtl ? [-right - from, to + left] : [left - from, to - right],
    );
  const { size } = first;
  if (room.every(([before, after]) => before > size && Math.abs(before - after) < size * 0.7))
    return 'center';
  if (room.every(([before, after]) => before > size * 3 && after < size * 0.5)) return 'end';
  const inner = room.slice(0, -1);
  if (inner.length >= 2 && inner.every(([, after]) => Math.abs(after) < size * 0.12))
    return 'justify';
  return 'start';
}
