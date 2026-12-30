import type { Draft } from './drafts.ts';
import type { Line } from './lines.ts';

/** So many lines have to be cut, and such a share of all texts. */
const MANY = { count: 3, share: 0.15 };
/** Shares of the size of the letters: how far two halves of a line may stand apart, up or down and in the line. */
const SAME_LINE = 0.2;
const ROOM = 1.1;
const OVER = 0.3;

/**
 * Some tags hold the beginning of one line and the end of the next, all down a page, as in the list of contents of a
 * guide in Arabic. In their order each text ends in the end of a line whose beginning only comes after it. The
 * cells of a table and columns never do that: what comes first there also stands first.
 */
export function cutLines(drafts: readonly Draft[]): boolean {
  const texts = drafts.flatMap((draft) =>
    draft.kind === 'text' && draft.lines.length > 0 ? [draft.lines] : [],
  );
  // One line by itself can be the label of a chart, with the next one beside it.
  const cuts = texts.filter(
    (lines, at) => lines.length > 1 && isCut(lines.at(-1), texts[at + 1]?.[0]),
  ).length;
  return cuts >= MANY.count && cuts > texts.length * MANY.share;
}

/** Whether the second stands in the same line right before the first. */
function isCut(end: Line | undefined, beginning: Line | undefined): boolean {
  if (end === undefined || beginning === undefined) return false;
  const size = Math.max(end.size, beginning.size);
  if (Math.abs(end.baseline - beginning.baseline) > size * SAME_LINE) return false;
  const room = end.isRtl ? beginning.box[0] - end.box[2] : end.box[0] - beginning.box[2];
  return room > -size * OVER && room < size * ROOM;
}
