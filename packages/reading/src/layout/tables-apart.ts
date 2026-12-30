import type { Cell, Table } from '../blocks.ts';
import type { Box } from '../letter.ts';
import type { Draft, ObjectDraft } from './drafts.ts';
import { looseOf, textsIn } from './loose-text.ts';
import { around } from './parts.ts';

/** Fewer rows beside the others are no table of their own. */
const LEAST = 3;

type CellBlock = Cell['blocks'][number];
interface Part {
  readonly rows: (readonly Cell[])[];
  box: Box | undefined;
}

/**
 * Tags can make one table of several that stand side by side: its rows go down the page, and then again beside
 * that. No row of such a table has a place, so each part becomes a table.
 */
export function tablesApart(draft: Draft): readonly Draft[] {
  if (draft.kind !== 'object' || draft.block.kind !== 'table') return [draft];
  const table: Table = draft.block;
  const parts: Part[] = [];
  const add = (cells: readonly Cell[]) => {
    const box = boxIn(cells.flatMap(({ blocks }) => blocks));
    const last = parts.at(-1);
    const isNext = box !== undefined && last?.box !== undefined && isBeside(box, last.box);
    if (last === undefined || isNext) parts.push({ rows: [cells], box });
    else {
      last.rows.push(cells);
      last.box = joined(last.box, box);
    }
  };
  for (const cells of table.rows) {
    const { own, above } = withoutNextHead(cells, parts.at(-1)?.box);
    add(own);
    for (const row of rowsFrom(above, table.columns.length)) add(row);
  }
  const isWhole = ({ rows, box }: Part) =>
    box !== undefined &&
    rows.length >= LEAST &&
    rows.every((cells, at) => cells.every(({ rowSpan }) => at + rowSpan <= rows.length));
  if (parts.length < 2 || !parts.every(isWhole)) return [draft];
  return parts.map(({ rows, box }, at): ObjectDraft => ({
    kind: 'object',
    block: { ...table, rows, headRows: at === 0 ? Math.min(table.headRows, rows.length) : 0 },
    box: box ?? draft.box,
  }));
}

/** The last cell of one table can hold the head of the next, which stands beside all of it and higher up. */
function withoutNextHead(
  cells: readonly Cell[],
  before: Box | undefined,
): { readonly own: readonly Cell[]; readonly above: readonly CellBlock[] } {
  const here = joined(before, boxIn(cells.flatMap(({ blocks }) => blocks.slice(0, 1))));
  const above: CellBlock[] = [];
  const own = cells.map((cell): Cell => {
    const isAway = cell.blocks.map((block, at) => {
      const box = boxIn([block]);
      return at > 0 && box !== undefined && here !== undefined && isBeside(box, here);
    });
    if (!isAway.includes(true)) return cell;
    above.push(...cell.blocks.filter((_, at) => isAway[at]));
    return { ...cell, blocks: cell.blocks.filter((_, at) => isAway[at] !== true) };
  });
  return above.length === 0 ? { own: cells, above } : { own, above };
}

/** Texts beside each other are a row. Under which columns they stand is found later, by their places. */
function rowsFrom(blocks: readonly CellBlock[], count: number): readonly (readonly Cell[])[] {
  const rows: { box: Box; readonly cells: { readonly left: number; readonly cell: Cell }[] }[] = [];
  const placed = blocks.flatMap((block) => {
    const box = boxIn([block]);
    return box === undefined ? [] : [{ block, box }];
  });
  for (const { block, box } of placed.toSorted((a, b) => a.box[1] - b.box[1])) {
    const last = rows.at(-1);
    const one = { left: box[0], cell: { columnSpan: 1, rowSpan: 1, blocks: [block] } };
    if (last !== undefined && box[1] < last.box[3] - 2 && last.cells.length < count) {
      last.cells.push(one);
      last.box = around([last.box, box]);
    } else rows.push({ box, cells: [one] });
  }
  return rows.map(({ cells }) => [
    ...cells.toSorted((a, b) => a.left - b.left).map(({ cell }) => cell),
    ...Array.from({ length: count - cells.length }, (): Cell => ({
      columnSpan: 1,
      rowSpan: 1,
      blocks: [],
    })),
  ]);
}

function boxIn(blocks: readonly CellBlock[]): Box | undefined {
  const boxes = textsIn(blocks).flatMap((text) => {
    const loose = looseOf(text);
    return loose === undefined ? [] : [loose.box];
  });
  return boxes.length === 0 ? undefined : around(boxes);
}
const joined = (one: Box | undefined, other: Box | undefined): Box | undefined =>
  one === undefined || other === undefined ? (one ?? other) : around([one, other]);

/** Higher than the end of all rows before it, and all of it beside them. */
const isBeside = (row: Box, before: Box): boolean =>
  row[3] < before[3] && (row[0] > before[2] - 1 || row[2] < before[0] + 1);
