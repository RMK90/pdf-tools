import {
  textOfBlock,
  type Block,
  type Borders,
  type Cell,
  type DocumentBlocks,
  type PageLayout,
  type Run,
  type TextLayout,
} from '@pdf-tools/pdf-core';

/** The blocks of a document as lines that a person can read, for the golden files. */
export function linesOfBlocks({ pages, pictures, fonts, furniture }: DocumentBlocks): string[] {
  return [
    ...pages.flatMap(({ page, source, sections, leftOut, notes, layout }) => [
      `page ${String(page + 1)} | ${[source, ...notes].join(' | ')}`,
      ...(layout === undefined ? [] : [pageLine(layout)]),
      ...leftOut.map(({ why, text }) => `${why} | ${text}`),
      ...sections.flatMap(({ columns, direction, blocks, places }) => [
        `columns ${String(columns)} | ${direction}${places === undefined ? '' : ` | ${places.map(boxed).join(' and ')}`}`,
        ...blocks.flatMap(linesOf),
      ]),
    ]),
    ...[...pictures].map(
      ([number, { type, width, height }]) =>
        `picture ${String(number)} | ${type} | ${String(width)} x ${String(height)}`,
    ),
    ...[...(furniture ?? [])].flatMap(([number, { why, box, blocks }]) => [
      `${why} ${String(number)} | ${boxed(box)}`,
      ...blocks.flatMap(linesOf),
    ]),
    ...[...(fonts ?? [])].map(
      ([number, { name, isSerif, isMono, widths }]) =>
        `font ${String(number)} | ${name}${isSerif ? ' | serif' : ''}${isMono ? ' | mono' : ''} | ${String(widths.size)} letters`,
    ),
  ];
}

const round = (value: number) => String(Math.round(value));
/** Where the look or the direction changes, a stroke stands between. */
const runsOf = (runs: readonly Run[]) =>
  runs
    .map(({ text, isBold, isUnderlined, field, rise }) => {
      const raised = rise === undefined ? text : `{${String(rise)} up ${text}}`;
      const own = isUnderlined === true ? `_${raised}_` : raised;
      const said = field === undefined ? own : `{${field} ${own}}`;
      return isBold ? `*${said}*` : said;
    })
    .join('|');

/* ---- The layout, where there is one ---- */

const boxed = (box: readonly number[]) => box.map(round).join(' ');
const pageLine = ({ content, header, footer, isFirstOfItsKind, number }: PageLayout) =>
  [
    `content ${boxed(content)}`,
    ...(header === undefined ? [] : [`header ${String(header)}`]),
    ...(footer === undefined ? [] : [`footer ${String(footer)}`]),
    ...(isFirstOfItsKind === true ? ['first of its kind'] : []),
    ...(number === undefined ? [] : [`says ${number.style} ${String(number.value)}`]),
  ].join(' | ');

const fine = (value: number) => String(Math.round(value * 10) / 10);
function placed(layout: TextLayout | undefined): string {
  if (layout === undefined) return '';
  const { box, indentStart, indentEnd, firstLine, before, lineHeight, lines, tabs, fill } = layout;
  return [
    ` @ ${boxed(box)}`,
    `in ${[indentStart, indentEnd, firstLine].map(fine).join(' ')}`,
    `down ${fine(before)}`,
    `${String(lines)} x ${fine(lineHeight)}`,
    ...tabs.map(({ at, align, leader }) => `tab ${fine(at)} ${align}${leader ?? ''}`),
    ...(fill === undefined ? [] : [`on ${fill}`]),
  ].join(', ');
}
const sidesOf = (borders: Borders) =>
  (['top', 'bottom', 'start', 'end'] as const).flatMap((side) => {
    const own = borders[side];
    return own === undefined ? [] : [`${side} ${fine(own.width)} ${own.colour}`];
  });
function lookOf({ look, blocks }: Cell): string {
  if (look === undefined) return '';
  const { fill, borders, padding, vertical } = look;
  const { top, bottom, start, end } = padding;
  const aligns = blocks.flatMap((own) => ('align' in own ? [own.align] : []));
  return ` [${[
    ...(fill === undefined ? [] : [fill]),
    ...sidesOf(borders),
    `room ${[top, bottom, start, end].map(fine).join(' ')}`,
    vertical,
    ...new Set(aligns),
  ].join(', ')}]`;
}

function linesOf(block: Block): string[] {
  switch (block.kind) {
    case 'heading':
      return [
        `heading ${String(block.level)} | ${block.direction} ${block.align} | ${runsOf(block.runs)}${placed(block.layout)}`,
      ];
    case 'paragraph':
      return [
        `paragraph${block.continues === true ? ' goes on' : ''} | ${block.direction} ${block.align} | ${runsOf(block.runs)}${placed(block.layout)}`,
      ];
    case 'list':
      return block.items.map(
        ({ label, number, depth, direction, runs, layout, textAt }) =>
          `item ${String(depth)} | ${direction} | ${label}${number === undefined ? '' : ` ${number.style} ${String(number.value)}`} | ${runsOf(runs)}${placed(layout)}${textAt === undefined ? '' : `, text ${fine(textAt)}`}`,
      );
    case 'table':
      return [
        `table | ${block.direction} | head ${String(block.headRows)} | ${block.columns.map((share) => round(share * 100)).join(' ')}${
          block.layout === undefined
            ? ''
            : ` @ ${boxed(block.layout.box)}, down ${fine(block.layout.before ?? 0)}, rows ${block.layout.rowHeights.map(fine).join(' ')}${block.layout.continues === undefined ? '' : `, ${block.layout.continues} goes on`}`
        }`,
        ...block.rows.map((cells) =>
          cells
            .map((cell) => {
              const { columnSpan, rowSpan, blocks } = cell;
              return [
                ...(columnSpan * rowSpan > 1 ? [`${String(columnSpan)}x${String(rowSpan)}`] : []),
                `${blocks.map((own) => textOfBlock(own)).join('/')}${lookOf(cell)}`,
              ].join(' ');
            })
            .join(' | '),
        ),
      ];
    case 'picture':
      return [
        `picture ${String(block.picture)} | ${block.box.map(round).join(' ')} | ${block.description ?? ''}${block.stands === undefined ? '' : ` | ${block.stands}, down ${fine(block.before ?? 0)}`}${block.turn === undefined ? '' : ` | turned ${String(block.turn)}`}`,
      ];
    case 'rule':
      return [`rule | ${block.box.map(round).join(' ')} | ${block.colour}`];
  }
}
