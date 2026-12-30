import type { Row } from '../lines.ts';
import { blockOf, type LooseBlock } from './blocks.ts';
import type { TextDraft } from './drafts.ts';
import { isInk, type Line } from './lines.ts';
import type { Region } from './page.ts';
import { around, boxOf } from './parts.ts';

/**
 * Only with the layout: the last line of a text over the whole width can be so short that it seems to be the
 * first of a column. It stands above all lines of the other columns, right below the text and in line with it.
 */
export function withLastLines(regions: readonly Region[]): Region[] {
  const out = [...regions];
  for (const [at, region] of out.entries()) {
    const above = out[at - 1];
    if (above?.count !== 1 || region.count < 2) continue;
    const boxIn = (row: Row | undefined) => {
      const letters = (row ?? []).flat().filter(isInk);
      return letters.length === 0 || letters[0] === undefined
        ? undefined
        : { box: around(letters.map(boxOf)), baseline: letters[0].baseline, size: letters[0].size };
    };
    const text = above.columns.flat();
    const [before, last] = [boxIn(text.at(-2)), boxIn(text.at(-1))];
    const firsts = region.columns.map((rows) => boxIn(rows[0])?.baseline ?? Infinity);
    const own = firsts.indexOf(Math.min(...firsts));
    const line = boxIn(region.columns[own]?.[0]);
    const next = Math.min(
      ...firsts.filter((_, nth) => nth !== own),
      boxIn(region.columns[own]?.[1])?.baseline ?? Infinity,
    );
    if (before === undefined || last === undefined || line === undefined) continue;
    const step = last.baseline - before.baseline;
    const isLast =
      line.size === last.size &&
      Math.abs(line.baseline - last.baseline - step) < 1 &&
      next - line.baseline > step * 1.3 &&
      (Math.abs(line.box[0] - last.box[0]) < 2 || Math.abs(line.box[2] - last.box[2]) < 2);
    if (!isLast) continue;
    out[at - 1] = { count: 1, columns: [[...text, ...(region.columns[own]?.slice(0, 1) ?? [])]] };
    out[at] = {
      ...region,
      columns: region.columns.map((rows, nth) => (nth === own ? rows.slice(1) : rows)),
    };
  }
  return out;
}

/** With the layout, a text that goes on in the next column is parted there, as at the end of a page. */
export function blocksOfColumns(draft: TextDraft): LooseBlock[] {
  return partedAtTops(draft.lines).flatMap((lines, at): LooseBlock[] => {
    const { kind, isFull, edges } = draft;
    const block = blockOf(
      at === 0
        ? { ...draft, lines }
        : { kind, isFull, lines, says: 'paragraph', ...(edges === undefined ? {} : { edges }) },
    );
    if (block === undefined) return [];
    return [at > 0 && block.kind === 'paragraph' ? { ...block, continues: true } : block];
  });
}

/** The lines of a text in pieces that go down the page only. */
export function partedAtTops(lines: readonly Line[]): Line[][] {
  const parts: Line[][] = [];
  for (const [at, line] of lines.entries()) {
    const last = lines[at - 1];
    if (last === undefined || line.baseline < last.baseline - 1) parts.push([line]);
    else parts.at(-1)?.push(line);
  }
  return parts;
}
