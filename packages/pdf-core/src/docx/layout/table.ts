import type {
  Block,
  Border,
  Borders,
  Box,
  Cell,
  CellLook,
  Heading,
  ListItem,
  Paragraph,
  Table,
} from '@pdf-tools/reading';
import { mark, twips } from '../write/xml.ts';
import { arrange, behind } from './arrange.ts';
import {
  borderXml,
  Flow,
  roomForDigits,
  shade,
  type Frame,
  type Ground,
  type Shared,
  type XmlItem,
} from './flow.ts';
import { boxOf } from './plan.ts';

/** A table in the file, to which the rows of the next page can be added. */
export interface TableItem extends XmlItem {
  readonly columns: readonly number[];
  readonly left: number;
  readonly right: number;
  readonly direction: Table['direction'];
  rows: string;
  readonly start: string;
}

interface Placement {
  readonly shared: Shared;
  /** The column of the page. */
  readonly frame: Frame;
  /** Where Word is on the page. */
  readonly y: number;
  /** The first row begins a page. */
  readonly startsPage: boolean;
  /** Its rows go on on the next page, so its head cannot come again there. */
  readonly goesOn: boolean;
  readonly marks: string;
}

/** Of a cell that says nothing: as in a table of Word. */
const PLAIN: CellLook = {
  borders: Object.fromEntries(
    (['top', 'bottom', 'start', 'end'] as const).map((side) => [
      side,
      { width: 0.5, colour: '000000', style: 'solid' } satisfies Border,
    ]),
  ) as Borders,
  padding: { top: 0, bottom: 0, start: 5.4, end: 5.4 },
  vertical: 'top',
};
const ROW = 14;

interface Placed {
  readonly cell: Cell | undefined;
  readonly look: CellLook;
  readonly at: number;
  readonly span: number;
  /** "above": a cell of a row above reaches down to here. */
  readonly merge: 'above' | 'begins' | undefined;
  readonly rows: number;
}

/** The cells of every row, with those that others cover. */
function gridOf({ columns, rows }: Table): Placed[][] {
  const reaching = new Map<number, { left: number; from: Placed }>();
  return rows.map((cells, row) => {
    const waiting = [...cells];
    const all: Placed[] = [];
    for (let at = 0; at < columns.length;) {
      const above = reaching.get(at);
      if (above !== undefined) {
        all.push({ ...above.from, cell: undefined, merge: 'above' });
        if (above.left === 1) reaching.delete(at);
        else reaching.set(at, { ...above, left: above.left - 1 });
        at += above.from.span;
        continue;
      }
      const cell = waiting.shift();
      const span = Math.min(cell?.columnSpan ?? 1, columns.length - at);
      const height = Math.min(cell?.rowSpan ?? 1, rows.length - row);
      const merge = height > 1 ? 'begins' : undefined;
      const own: Placed = { cell, look: cell?.look ?? PLAIN, at, span, merge, rows: height };
      all.push(own);
      if (height > 1) reaching.set(at, { left: height - 1, from: own });
      at += span;
    }
    return all;
  });
}

/** In shares of a table: no page shows so narrow a column. */
const NO_WIDTH = 0.001;

/**
 * Without the columns that have no width and no text. The tags of a PDF can name them, and Word would give each
 * the width that it wants, and take that from the others (measured).
 */
function withoutThin(table: Table): Table {
  const total = table.columns.reduce((sum, share) => sum + share, 0);
  const thin = table.columns.map((share) => share < total * NO_WIDTH);
  if (!thin.includes(true)) return table;
  const grid = gridOf(table);
  const widthOf = ({ at, span }: Placed) => {
    const own = thin.slice(at, at + span);
    return own.filter((isThin) => !isThin).length;
  };
  // A text keeps the column that it stands in.
  for (const own of grid.flat())
    if ((own.cell?.blocks.length ?? 0) > 0 && widthOf(own) === 0) thin[own.at] = false;
  return {
    ...table,
    columns: table.columns.filter((_, at) => thin[at] !== true),
    rows: grid.map((row) =>
      row.flatMap((own) => {
        const columnSpan = widthOf(own);
        return own.cell === undefined || columnSpan === 0 ? [] : [{ ...own.cell, columnSpan }];
      }),
    ),
  };
}

/** So far over an edge, a text still stands in its cell: its box is a little wider than its letters. */
const OVER = 4;

/**
 * The edges between the columns. The tags of a PDF can name others than it draws. The texts are drawn, so an
 * edge that cuts through them goes to where it cuts the fewest.
 */
function betweenTexts(
  grid: readonly (readonly Placed[])[],
  sides: readonly number[],
  box: Box,
  direction: Table['direction'],
): readonly number[] {
  const texts = grid.flat().flatMap(({ cell, at, span }) =>
    (cell?.blocks ?? []).flatMap((block) => {
      const own = boxOf(block);
      if (own === undefined) return [];
      const [near, far] =
        direction === 'rtl'
          ? [box[2] - own[2], box[2] - own[0]]
          : [own[0] - box[0], own[2] - box[0]];
      return [{ near, far, from: at, to: at + span }];
    }),
  );
  const own = sides.map((side, at) => {
    if (at === 0 || at === sides.length - 1) return side;
    const ends = texts.flatMap(({ to, far }) => (to <= at ? [far] : []));
    const begins = texts.flatMap(({ from, near }) => (from >= at ? [near] : []));
    const cutsAt = (place: number) =>
      ends.filter((end) => end > place + OVER).length +
      begins.filter((begin) => begin < place - OVER).length;
    let [place, cuts] = [side, cutsAt(side)];
    if (cuts === 0) return side;
    for (const end of new Set(ends.map(Math.round))) {
      const after = Math.min(...begins.filter((begin) => begin >= end));
      const between = Number.isFinite(after) ? (end + after) / 2 : end;
      const own = cutsAt(between);
      if (own < cuts) [place, cuts] = [between, own];
    }
    return place;
  });
  return own.every((side, at) => at === 0 || side >= (own[at - 1] ?? 0)) ? own : sides;
}

/** The text stays at its place on the page when an edge of its cell moves. */
function paddedAnew(own: Placed, from: readonly number[], to: readonly number[]): Placed {
  const [start, end] = [own.at, Math.min(own.at + own.span, to.length - 1)];
  const [atStart, atEnd] = [start, end].map((side) => (to[side] ?? 0) - (from[side] ?? 0));
  if (!atStart && !atEnd) return own;
  const { padding } = own.look;
  const moved = {
    start: Math.max(0, padding.start - (atStart ?? 0)),
    end: Math.max(0, padding.end + (atEnd ?? 0)),
  };
  return { ...own, look: { ...own.look, padding: { ...padding, ...moved } } };
}

/**
 * A table at its place on the page, with columns and rows as wide and high as they were. What Word does with
 * borders and with the room in a cell was measured: docs/tools/docx.md, "Tables".
 */
export function tableOf(
  given: Table,
  how: Placement,
): { item: TableItem; bottom: number; hanging: string } {
  const table = withoutThin(given);
  let hanging = '';
  const { direction, columns } = table;
  const { frame, shared } = how;
  const said = gridOf(table);
  const box: Box = table.layout?.box ?? [frame.left, how.y, frame.right, how.y];
  const heights = table.layout?.rowHeights ?? guessedHeights(table, box, shared);
  const total = columns.reduce((sum, share) => sum + share, 0) || 1;
  const saidSides = columns.reduce<number[]>(
    (all, share) => [...all, (all.at(-1) ?? 0) + (share / total) * (box[2] - box[0])],
    [0],
  );
  const sides = betweenTexts(said, saidSides, box, direction);
  const grid = said.map((row) => row.map((own) => paddedAnew(own, saidSides, sides)));
  const places = sides.map(twips);
  const between = (all: readonly number[], from: number, count: number) =>
    (all[Math.min(from + count, all.length - 1)] ?? 0) - (all[from] ?? 0);
  /** The lines between the rows. */
  const edges = heights.reduce<number[]>((all, own) => [...all, (all.at(-1) ?? 0) + own], [box[1]]);
  /** Those in Word, where a row is at least as high as its texts. */
  const inWord = [how.startsPage ? box[1] : Math.max(box[1], how.y)];
  /** Of cells over several rows: the row that they end with, and how far down their texts reach. */
  const reaching: { readonly last: number; readonly down: number }[] = [];
  /** How thick the line above each row is, and below the last one. */
  const lines = Array.from({ length: grid.length + 1 }, (_, row) =>
    Math.max(
      0,
      ...(grid[row] ?? []).map(({ look, merge }) =>
        merge === 'above' ? 0 : (look.borders.top?.width ?? 0),
      ),
      ...(grid[row - 1] ?? []).map(({ look }) => look.borders.bottom?.width ?? 0),
    ),
  );

  const cellXml = (own: Placed, row: number, isFirst: boolean): { xml: string; down: number } => {
    const { cell, look, at, span, merge } = own;
    const { padding, borders, vertical } = look;
    const width = between(sides, at, span);
    const [start, end] = marginsOf(own);
    const from =
      direction === 'rtl' ? box[2] - (sides[at] ?? 0) - width : box[0] + (sides[at] ?? 0);
    const [left, right] = direction === 'rtl' ? [end, start] : [start, end];
    const [seenLeft, seenRight] =
      direction === 'rtl' ? [padding.end, padding.start] : [padding.start, padding.end];
    const inside: Frame = {
      left: from + left,
      right: from + width - right,
      from: from + seenLeft,
      to: from + width - seenRight,
      spare: [start, end],
    };
    // Word leaves out the room above the first line of a page, so there the cell has it as its margin.
    const line = (lines[row] ?? 0) / 2;
    const top = isFirst && how.startsPage ? Math.max(0, padding.top - line) : 0;
    const flow = new Flow(shared, (inWord[row] ?? 0) + line + top);
    /** Room above the text that Word finds itself. */
    let above = 0;
    if (isFirst && at === 0) {
      flow.marks = how.marks;
      flow.startsPage = how.startsPage;
    }
    if (cell !== undefined && look.turn !== undefined) {
      const high = between(edges, row, own.rows);
      const [blocks, end] = asLevel(cell.blocks, high);
      flow.y = 0;
      const frame: Frame = { left: 0, right: high, from: 0, to: high };
      const ground = { boxes: look.fill === undefined ? [] : [[0, 0, high, end] as const] };
      hanging += blocksInto(flow, blocks, frame, ground, shared, direction);
    } else if (cell !== undefined) {
      const ground = { boxes: look.fill === undefined ? [] : [cellBox(own, row)] };
      const tops = cell.blocks.flatMap((block) => boxOf(block)?.[1] ?? []);
      const first = tops.length === 0 ? flow.y : Math.min(...tops);
      // In the middle or at the bottom, Word finds the place itself. A text below its own row belongs to
      // rows that the PDF names otherwise than it draws them: with its room above, each would be a page high.
      const isBelow = first > (edges[Math.min(row + own.rows, edges.length - 1)] ?? first);
      if (vertical !== 'top' || isBelow) {
        above = Math.max(0, first - flow.y);
        flow.y += above;
      }
      hanging += blocksInto(flow, cell.blocks, inside, ground, shared, direction);
      if (vertical === 'bottom')
        flow.gap(flow.y + padding.bottom - (lines[row + own.rows] ?? 0) / 2);
    }
    // Word wants a paragraph in every cell, and one at its end.
    if (flow.last === undefined) flow.tiny();
    const down = look.turn === undefined ? flow.y - above + (lines[row + own.rows] ?? 0) / 2 : 0;
    const side = (name: string, room: number) =>
      `<w:${name} w:w="${String(Math.max(0, twips(room)))}" w:type="dxa"/>`;
    const xml = [
      `<w:tc><w:tcPr><w:tcW w:w="${String(between(places, at, span))}" w:type="dxa"/>`,
      span > 1 ? mark('gridSpan', span) : '',
      merge === 'above' ? mark('vMerge') : merge === 'begins' ? mark('vMerge', 'restart') : '',
      `<w:tcBorders>${borderXml('top', borders.top)}${borderXml('left', borders.start)}${borderXml('bottom', borders.bottom)}${borderXml('right', borders.end)}</w:tcBorders>`,
      look.fill === undefined ? '' : shade(look.fill),
      look.turn === undefined
        ? `<w:tcMar>${side('top', top)}${side('left', start)}${side('bottom', 0)}${side('right', end)}</w:tcMar>`
        : mark('textDirection', look.turn === 270 ? 'btLr' : 'tbRl') + mark('vAlign', 'center'),
      vertical === 'top' || look.turn !== undefined
        ? ''
        : mark('vAlign', vertical === 'middle' ? 'center' : 'bottom'),
      `</w:tcPr>${flow.xml()}</w:tc>`,
    ].join('');
    return { xml, down };
  };
  const cellBox = ({ at, span, rows }: Placed, row: number): Box => {
    const [near, far] = [sides[at] ?? 0, (sides[at] ?? 0) + between(sides, at, span)];
    const [left, right] =
      direction === 'rtl' ? [box[2] - far, box[2] - near] : [box[0] + near, box[0] + far];
    return [left, edges[row] ?? 0, right, edges[Math.min(row + rows, edges.length - 1)] ?? 0];
  };

  const rows = grid.map((cells, row) => {
    const [above, below] = [lines[row] ?? 0, lines[row + 1] ?? 0];
    // Word adds the line above a row, and the margins of its cells, to the height that it is told.
    const margin =
      row === 0 && how.startsPage
        ? Math.max(0, ...cells.map(({ look }) => look.padding.top - above / 2))
        : 0;
    const made = cells.map((cell) => cellXml(cell, row, row === 0));
    for (const [at, { merge, rows }] of cells.entries())
      if (merge !== 'above') reaching.push({ last: row + rows - 1, down: made[at]?.down ?? 0 });
    // A row that came out too high takes the room from those below it, as far as they have some.
    const top = inWord[row] ?? 0;
    const end = Math.max(top + TINY / 20, edges[row + 1] ?? top + ROW);
    const height = end - top - above / 2 - below / 2 - margin;
    inWord.push(Math.max(end, ...reaching.flatMap(({ last, down }) => (last === row ? down : []))));
    const isHead = row < table.headRows && !how.goesOn && table.layout?.continues === undefined;
    return (
      `<w:tr><w:trPr>${mark('cantSplit')}` +
      `<w:trHeight w:val="${String(Math.max(TINY, twips(height)))}" w:hRule="atLeast"/>` +
      `${isHead ? mark('tblHeader') : ''}</w:trPr>` +
      `${made.map(({ xml }) => xml).join('')}</w:tr>`
    );
  });

  const indent = direction === 'rtl' ? frame.right - box[2] : box[0] - frame.left;
  const none = (name: string) => `<w:${name} w:w="0" w:type="dxa"/>`;
  const start =
    `<w:tbl><w:tblPr>${mark('tblStyle', 'TableNormal')}${direction === 'rtl' ? mark('bidiVisual') : ''}` +
    `<w:tblW w:w="${String(places.at(-1) ?? 0)}" w:type="dxa"/><w:tblInd w:w="${String(twips(indent))}" w:type="dxa"/>` +
    `<w:tblLayout w:type="fixed"/><w:tblCellMar>${none('top')}${none('left')}${none('bottom')}${none('right')}</w:tblCellMar></w:tblPr>` +
    `<w:tblGrid>${columns.map((_, at) => `<w:gridCol w:w="${String(between(places, at, 1))}"/>`).join('')}</w:tblGrid>`;
  const all = rows.join('');
  const item: TableItem = {
    ...{ kind: 'xml', columns, left: box[0], right: box[2], direction, start, rows: all },
    xml: `${start}${all}</w:tbl>`,
  };
  return { item, bottom: inWord.at(-1) ?? box[3], hanging };
}

/** Text that stands upright, as Word sees it: one below the other, and as long as they are high on the page. */
function asLevel(blocks: Cell['blocks'], long: number): [blocks: Block[], end: number] {
  let y = 0;
  const own = blocks.map((block): Block => {
    if ((block.kind !== 'paragraph' && block.kind !== 'heading') || block.layout === undefined)
      return block;
    const { box, lines, lineHeight } = block.layout;
    const [half, middle, top] = [(box[3] - box[1]) / 2, long / 2, y];
    y += lines * lineHeight;
    return { ...block, layout: { ...block.layout, box: [middle - half, top, middle + half, y] } };
  });
  return [own, y];
}

const TINY = 20;

/** Whether the rows of a table on the next page are more rows of this one. */
export function isSameTable(item: TableItem, table: Table): boolean {
  const { columns, layout, direction } = withoutThin(table);
  return (
    layout !== undefined &&
    item.direction === direction &&
    item.columns.length === columns.length &&
    item.columns.every((share, at) => Math.abs(share - (columns[at] ?? 0)) < 0.02) &&
    Math.abs(item.left - layout.box[0]) < 4 &&
    Math.abs(item.right - layout.box[2]) < 4
  );
}

export function addRows(item: TableItem, { rows }: TableItem): void {
  item.rows += rows;
  item.xml = `${item.start}${item.rows}</w:tbl>`;
}

/**
 * The page shows how far the text is from the end of its cell, and not how far it may go. A text of one line
 * may go as near to the end as it is to the start. An empty cell has none: Word makes a cell as wide as its
 * margins, and the others of its row narrower.
 */
function marginsOf({ cell, look: { padding } }: Placed): readonly [number, number] {
  const texts = (cell?.blocks ?? []).flatMap(textsOf);
  const { start, end } = padding;
  if (cell === undefined || cell.blocks.length === 0) return [0, 0];
  if (texts.some(({ layout }) => (layout?.lines ?? 1) > 1)) return [start, end];
  const least = Math.min(start, end);
  const starts = texts.every(({ align }) => align === 'start' || align === 'justify');
  const ends = texts.every(({ align }) => align === 'end');
  return starts ? [start, least] : ends ? [least, end] : [least, least];
}

const textsOf = (block: Block): readonly (Heading | Paragraph | ListItem)[] =>
  block.kind === 'list'
    ? block.items
    : block.kind === 'heading' || block.kind === 'paragraph'
      ? [block]
      : [];

function guessedHeights(
  { rows, columns }: Table,
  [left, , right]: Box,
  { fonts }: Shared,
): number[] {
  const width = (right - left) / Math.max(columns.length, 1);
  return rows.map((cells) =>
    Math.max(
      ROW,
      ...cells.map(({ blocks, columnSpan }) =>
        blocks.reduce((sum, block) => {
          if (block.kind !== 'paragraph' && block.kind !== 'heading') return sum + ROW;
          const wide = block.runs.reduce((all, run) => all + fonts.widthOf(run), 0);
          const size = Math.max(6, ...block.runs.map((run) => run.size));
          return (
            sum + Math.max(1, Math.ceil(wide / Math.max(10, width * columnSpan - 11))) * size * 1.25
          );
        }, 2),
      ),
    ),
  );
}

/** Blocks of a cell, of a header or of a footer. Gives what hangs at its own place. */
export function blocksInto(
  flow: Flow,
  blocks: readonly Block[],
  frame: Frame,
  ground: Ground,
  shared: Shared,
  direction: Table['direction'],
): string {
  const outside = blocks.filter((block) => isOutside(block, frame));
  const { inFlow, apart } = arrange(blocks.filter((block) => !outside.includes(block)));
  return (
    inOrder(flow, inFlow, frame, ground, shared, direction) +
    apartFrom(apart, frame, ground, shared, direction) +
    outside.map((block) => alone(block, frame, ground, shared, direction)).join('')
  );
}

/** Tags can put a text into a cell that stands elsewhere on the page. */
function isOutside(block: Block, { left, right, spare }: Frame): boolean {
  if (spare === undefined || (block.kind !== 'paragraph' && block.kind !== 'heading')) return false;
  const box = block.layout?.box;
  if (box === undefined) return false;
  const most = Math.max(3 * OVER, (box[2] - box[0]) / 4);
  return left - box[0] > most || box[2] - right > most;
}

/** A text at its place, with nothing of what it is said to stand in. */
function alone(
  block: Block,
  cell: Frame,
  ground: Ground,
  shared: Shared,
  direction: Table['direction'],
): string {
  if ((block.kind !== 'paragraph' && block.kind !== 'heading') || block.layout === undefined)
    return '';
  const { layout } = block;
  const [left, , right] = layout.box;
  const moved = block.direction === 'rtl' ? right - cell.to : cell.from - left;
  const tabs = layout.tabs.map((tab) => ({ ...tab, at: tab.at + moved }));
  const own = { ...layout, indentStart: Math.max(0, -layout.firstLine), indentEnd: 0, tabs };
  const frame: Frame = { left, right, from: left, to: right };
  return apartFrom([{ ...block, layout: own }], frame, ground, shared, direction);
}

/** What cannot stand in the running text: each at its place on the page. */
export function apartFrom(
  blocks: readonly Block[],
  frame: Frame,
  ground: Ground,
  shared: Shared,
  direction: Table['direction'],
): string {
  return blocks
    .map((block) => {
      if (block.kind === 'picture') return shared.drawings.onPage(behind(block));
      if (block.kind === 'rule') return shared.drawings.line(block);
      const box = boxOf(block);
      if (box === undefined) return '';
      const [left, top, right, bottom] = box;
      const texts = textsOf(block);
      const isLine = texts.every(({ layout }) => (layout?.lines ?? 1) === 1);
      // A line gets a little room at both sides, and all other text as much as it had.
      const digits = Math.max(0, ...texts.map(({ runs }) => roomForDigits(runs, shared.fonts)));
      const free = block.kind === 'table' ? 0 : isLine ? 4 + (right - left) * 0.12 + digits : 0;
      const ends = texts.map(({ layout }) => layout?.indentEnd ?? 0);
      const far = block.kind === 'table' || isLine ? 0 : Math.min(...ends);
      const isRight = direction === 'rtl';
      const own: Frame = {
        left: Math.min(left - free, isRight && !isLine ? frame.from + far : left),
        right: Math.max(right + free, isRight || isLine ? right : frame.to - far),
        ...{ from: frame.from, to: frame.to },
      };
      const inside = new Flow(shared, top);
      const hanging = inOrder(inside, [block], own, ground, shared, direction);
      // A box ends with a paragraph, as a cell does.
      if (inside.last?.kind !== 'paragraph') inside.tiny();
      const place: Box = [own.left, top, own.right, Math.max(bottom, inside.y) + 6];
      return shared.drawings.text(place, inside.xml()) + hanging;
    })
    .join('');
}

/** One below the other. */
export function inOrder(
  flow: Flow,
  blocks: readonly Block[],
  frame: Frame,
  ground: Ground,
  shared: Shared,
  direction: Table['direction'],
  /** Where what follows these blocks begins. */
  after?: number,
): string {
  let hanging = '';
  for (const [at, block] of blocks.entries()) {
    switch (block.kind) {
      case 'heading':
      case 'paragraph':
        flow.text(block, frame, ground);
        break;
      case 'list':
        for (const item of block.items) flow.item(item, block.direction, frame, ground);
        break;
      case 'picture':
        if (block.stands !== undefined && block.stands !== 'line')
          hanging += shared.drawings.onPage(block);
        else flow.picture(block, frame, direction);
        break;
      case 'rule':
        hanging += flow.rule(block, frame, topAfter(blocks.slice(at + 1)) ?? after);
        break;
      case 'table':
        hanging += tableInto(flow, block, frame, shared, false);
        break;
    }
  }
  return hanging;
}

/** A table in the flow, with the room above it. Gives what hangs at its own place. */
export function tableInto(
  flow: Flow,
  table: Table,
  frame: Frame,
  shared: Shared,
  goesOn: boolean,
): string {
  // Word makes one of two tables that touch.
  if (flow.last?.kind === 'xml') flow.tiny();
  flow.gap(table.layout?.box[1] ?? flow.y);
  const { marks, y } = flow;
  flow.marks = '';
  const made = tableOf(table, { shared, frame, y, goesOn, startsPage: false, marks });
  flow.add(made.item);
  flow.y = made.bottom;
  return made.hanging;
}

/** Where the next block that takes room begins. */
export function topAfter(blocks: readonly Block[]): number | undefined {
  for (const block of blocks) {
    const top = boxOf(block)?.[1];
    if (top !== undefined) return top;
  }
  return undefined;
}
