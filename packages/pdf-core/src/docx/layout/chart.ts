import type { Block, Border, Box, Cell, Rule, Table } from '@pdf-tools/reading';

/** In points: words of one line may lie across each other by so much. */
const LAP = 2.5;
/** So many cells with words across each other. One can be a cell with a note at its side. */
const CELLS = 2;

const boxOfWord = (block: Cell['blocks'][number]): Box[] =>
  (block.kind === 'paragraph' || block.kind === 'heading') && block.layout?.lines === 1
    ? [block.layout.box]
    : [];

/** Whether two words stand beside each other, one a little lower. In a cell that no row is high enough for. */
function hasLaps({ blocks }: Cell): boolean {
  const boxes = blocks.flatMap(boxOfWord);
  return boxes.some((one) =>
    boxes.some(
      (other) =>
        one[2] <= other[0] && Math.min(one[3], other[3]) - Math.max(one[1], other[1]) > LAP,
    ),
  );
}

/** The lines of a chart and the numbers at its sides, which the reader takes for a table. */
function isChart({ rows, layout }: Table, drawings: readonly Box[]): boolean {
  if (layout === undefined || layout.continues !== undefined) return false;
  const { box } = layout;
  const cells = rows.flat();
  const isText = ({ blocks, look, rowSpan }: Cell) =>
    rowSpan === 1 &&
    look?.fill === undefined &&
    look?.turn === undefined &&
    blocks.every(({ kind }) => kind === 'paragraph' || kind === 'heading');
  return (
    cells.filter(hasLaps).length >= CELLS &&
    cells.every(isText) &&
    drawings.some(
      ([left, top, right, bottom]) =>
        top <= box[1] &&
        bottom >= box[3] &&
        Math.min(right, box[2]) - Math.max(left, box[0]) > (box[2] - box[0]) / 2,
    )
  );
}

/** A table that is a part of a chart becomes its words and its lines, each at its place on the page. */
export const withoutCharts = (
  blocks: readonly Block[],
  drawings: readonly Box[],
  column: readonly [number, number],
): Block[] =>
  blocks.flatMap((block) =>
    block.kind === 'table' && isChart(block, drawings)
      ? [...linesOf(block), ...block.rows.flat().flatMap((cell) => wordsOf(cell, column))]
      : [block],
  );

/** They say how far they stand from the sides of their cell, and now from those of the column. */
function wordsOf({ blocks }: Cell, [left, right]: readonly [number, number]): Block[] {
  return blocks.map((block) => {
    if ((block.kind !== 'paragraph' && block.kind !== 'heading') || block.layout === undefined)
      return block;
    const { box, tabs, indentStart, firstLine } = block.layout;
    const isRtl = block.direction === 'rtl';
    const [start, end] = isRtl ? [right - box[2], box[0] - left] : [box[0] - left, right - box[2]];
    const moved = start - indentStart - firstLine;
    const layout = {
      ...block.layout,
      ...{ indentStart: start, indentEnd: block.align === 'end' ? end : 0, firstLine: 0 },
      tabs: tabs.map((tab) => ({ ...tab, at: tab.at + moved })),
    };
    return { ...block, layout };
  });
}

function linesOf({ rows, columns, layout, direction }: Table): Rule[] {
  if (layout === undefined) return [];
  const [left, top, right] = layout.box;
  const across = (share: number) =>
    direction === 'rtl' ? right - share * (right - left) : left + share * (right - left);
  const edges = layout.rowHeights.reduce(
    (all, height) => [...all, (all.at(-1) ?? 0) + height],
    [top],
  );
  const found = new Map<string, Rule>();
  const add = (border: Border | undefined, box: Box) => {
    if (border === undefined) return;
    const { width, colour, style } = border;
    const broken = style === 'dashed' || style === 'dotted' ? { style } : {};
    const own: Box = [Math.min(box[0], box[2]), box[1], Math.max(box[0], box[2]), box[3]];
    const key = own.map((side) => side.toFixed(1)).join(' ');
    if (!found.has(key)) found.set(key, { kind: 'rule', box: own, width, colour, ...broken });
  };
  for (const [row, cells] of rows.entries()) {
    let share = 0;
    for (const { columnSpan, look } of cells) {
      const start = across(share);
      for (let at = 0; at < columnSpan; at++) share += columns[at] ?? 0;
      const end = across(share);
      const [above, below] = [edges[row] ?? top, edges[row + 1] ?? top];
      add(look?.borders.top, [start, above, end, above]);
      add(look?.borders.bottom, [start, below, end, below]);
      add(look?.borders.start, [start, above, start, below]);
      add(look?.borders.end, [end, above, end, below]);
    }
  }
  return [...found.values()];
}
