import { textOfBlock, type Block, type DocumentBlocks, type Run } from '@pdf-tools/pdf-core';

/** The blocks of a document as lines that a person can read, for the golden files. */
export function linesOfBlocks({ pages, pictures }: DocumentBlocks): string[] {
  return [
    ...pages.flatMap(({ page, source, sections, leftOut, notes }) => [
      `page ${String(page + 1)} | ${[source, ...notes].join(' | ')}`,
      ...leftOut.map(({ why, text }) => `${why} | ${text}`),
      ...sections.flatMap(({ columns, direction, blocks }) => [
        `columns ${String(columns)} | ${direction}`,
        ...blocks.flatMap(linesOf),
      ]),
    ]),
    ...[...pictures].map(
      ([number, { type, width, height }]) =>
        `picture ${String(number)} | ${type} | ${String(width)} x ${String(height)}`,
    ),
  ];
}

const round = (value: number) => String(Math.round(value));
/** Where the look or the direction changes, a stroke stands between. */
const runsOf = (runs: readonly Run[]) =>
  runs.map(({ text, isBold }) => (isBold ? `*${text}*` : text)).join('|');

function linesOf(block: Block): string[] {
  switch (block.kind) {
    case 'heading':
      return [
        `heading ${String(block.level)} | ${block.direction} ${block.align} | ${runsOf(block.runs)}`,
      ];
    case 'paragraph':
      return [
        `paragraph${block.continues === true ? ' goes on' : ''} | ${block.direction} ${block.align} | ${runsOf(block.runs)}`,
      ];
    case 'list':
      return block.items.map(
        ({ label, number, depth, direction, runs }) =>
          `item ${String(depth)} | ${direction} | ${label}${number === undefined ? '' : ` ${number.style} ${String(number.value)}`} | ${runsOf(runs)}`,
      );
    case 'table':
      return [
        `table | ${block.direction} | head ${String(block.headRows)} | ${block.columns.map((share) => round(share * 100)).join(' ')}`,
        ...block.rows.map((cells) =>
          cells
            .map(({ columnSpan, rowSpan, blocks }) =>
              [
                ...(columnSpan * rowSpan > 1 ? [`${String(columnSpan)}x${String(rowSpan)}`] : []),
                blocks.map((own) => textOfBlock(own)).join('/'),
              ].join(' '),
            )
            .join(' | '),
        ),
      ];
    case 'picture':
      return [
        `picture ${String(block.picture)} | ${block.box.map(round).join(' ')} | ${block.description ?? ''}`,
      ];
    case 'rule':
      return [`rule | ${block.box.map(round).join(' ')} | ${block.colour}`];
  }
}
