import type { Cluster } from '../clusters.ts';
import { cellOf, isInk, lettersIn, lineOf, type Line, type LineCell } from './lines.ts';

/** Shares of the size of the letters: so far up or down it is one row, and so far apart it has two cells. */
const SAME_ROW = 0.25;
const CELL = 1;
/** Of its line. A small number is no larger. */
const SMALL = 0.85;

/**
 * Tags can part what stands in one row of the page: the number of a step from the step, or the "(0)" over
 * another small number from its formula. As lines, one below the other, they would be higher than the page has
 * them. For a text with its layout only.
 */
export function onRows(lines: Line[]): Line[] {
  const rows: Line[] = [];
  for (const line of lines) {
    const last = rows.at(-1);
    const row = last === undefined ? undefined : inOneRow(last, line);
    if (row === undefined) rows.push(line);
    else rows[rows.length - 1] = row;
  }
  return rows.length === lines.length ? lines : rows;
}

function inOneRow(one: Line, other: Line): Line | undefined {
  const size = Math.max(one.size, other.size);
  const { isRtl } = one;
  if (Math.abs(one.baseline - other.baseline) > size * SAME_ROW) return undefined;
  const room = isRtl ? one.box[0] - other.box[2] : other.box[0] - one.box[2];
  if (room > -size * SAME_ROW) {
    const [last, next] = [one.cells.at(-1), other.cells[0]];
    if (last === undefined || next === undefined) return undefined;
    if (room > size * CELL) return lineOf([...one.cells, ...other.cells], isRtl);
    return lineOf(
      [...one.cells.slice(0, -1), joined(last, next.letters), ...other.cells.slice(1)],
      isRtl,
    );
  }
  // One lies over the other. A small one goes after the last letter that begins before it.
  const [small, large] = one.size < other.size ? [one, other] : [other, one];
  const letters = lettersIn(small);
  const [first] = letters.filter(isInk);
  if (first === undefined || small.size > large.size * SMALL) return undefined;
  const isBefore = (own: Cluster) =>
    isInk(own) && (isRtl ? own.right > first.right : own.left < first.left);
  const at = large.cells.findLastIndex((cell) => cell.letters.some(isBefore));
  const cell = large.cells[at];
  if (cell === undefined) return undefined;
  const after = cell.letters.findLastIndex(isBefore) + 1;
  const own = [...cell.letters.slice(0, after), ...letters, ...cell.letters.slice(after)];
  return lineOf(large.cells.with(at, cellOf(own)), isRtl);
}

function joined({ letters }: LineCell, next: readonly Cluster[]): LineCell {
  const last = letters.at(-1);
  const space = last === undefined || !isInk(last) ? [] : [{ ...last, text: ' ' }];
  return cellOf([...letters, ...space, ...next]);
}
