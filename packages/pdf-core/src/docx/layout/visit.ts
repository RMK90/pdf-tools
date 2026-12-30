import type { Block, DocumentBlocks, Run } from '@pdf-tools/reading';

/** All runs of a block, those of its cells and the labels of its items too. */
export function runsIn(block: Block): readonly Run[] {
  switch (block.kind) {
    case 'heading':
    case 'paragraph':
      return block.runs;
    case 'list':
      return block.items.flatMap(({ runs, labelRun }) =>
        labelRun === undefined ? runs : [labelRun, ...runs],
      );
    case 'table':
      return block.rows.flat().flatMap(({ blocks }) => blocks.flatMap(runsIn));
    case 'picture':
    case 'rule':
      return [];
  }
}

export function* blocksOf({ pages, furniture }: DocumentBlocks): Generator<Block> {
  for (const { sections } of pages) for (const { blocks } of sections) yield* blocks;
  for (const { blocks } of furniture?.values() ?? []) yield* blocks;
}

export function* runsOf(document: DocumentBlocks): Generator<Run> {
  for (const block of blocksOf(document)) yield* runsIn(block);
}
