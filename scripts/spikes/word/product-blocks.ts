import {
  textOfBlock as textOf,
  type Block as Product,
  type PageBlocks,
  type Run as ProductRun,
} from '../../../packages/reading/src/index.ts';
import type { Block, TextBlock } from './blocks.ts';

/** Blocks of the product as those of the study, so that the same yardstick measures both. */
export const asSpikeBlocks = ({ sections }: PageBlocks): Block[] =>
  sections.flatMap(({ blocks }) => blocks.flatMap(asSpike));

function asSpike(block: Product): Block[] {
  const runsOf = (runs: readonly ProductRun[]) =>
    runs.map(({ text, isBold, size }) => ({ text, isBold, size }));
  switch (block.kind) {
    case 'heading':
    case 'paragraph':
      return [
        {
          kind: block.kind,
          isRtl: block.direction === 'rtl',
          runs: runsOf(block.runs),
          ...(block.kind === 'heading' ? { level: block.level } : {}),
        },
      ];
    case 'list':
      return block.items.map((item): TextBlock => ({
        kind: 'item',
        isRtl: item.direction === 'rtl',
        label: item.label,
        runs: runsOf(item.runs),
      }));
    case 'table':
      return [
        {
          kind: 'table',
          isRtl: block.direction === 'rtl',
          rows: block.rows.map((cells) => cells.map(({ blocks }) => blocks.map(textOf).join(' '))),
        },
      ];
    case 'picture':
    case 'rule':
      return [];
  }
}
