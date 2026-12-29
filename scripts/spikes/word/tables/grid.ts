import { textOfBlock, type Table } from '../../../../packages/reading/src/index.ts';

/** A cell that covers others stands in the first of its places, and the others are empty. */
export function gridOf({ rows, columns }: Table): string[][] {
  const grid = rows.map(() => columns.map((): string | undefined => undefined));
  for (const [at, cells] of rows.entries())
    for (const { blocks, columnSpan, rowSpan } of cells) {
      const first = grid[at]?.indexOf(undefined) ?? 0;
      for (const row of grid.slice(at, at + rowSpan)) row.fill('', first, first + columnSpan);
      grid[at]?.splice(first, 1, blocks.map(textOfBlock).join(' '));
    }
  return grid.map((cells) => cells.map((text) => text ?? ''));
}
