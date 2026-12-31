import {
  BASELINE,
  type Block,
  type Cell,
  type TabStop,
  type Table,
  type TextLayout,
} from '../blocks.ts';
import type { Direction } from '../direction.ts';
import type { Box } from '../letter.ts';
import { round } from './ground.ts';
import { boxOfSpans, LEADING, looseOf, type LooseText, type Span } from './loose-text.ts';
import type { PlacedTab } from './runs.ts';

export type Align = 'start' | 'center' | 'end' | 'justify';

/** Where blocks stand below each other: a column of the page, or a cell within its padding. */
export interface Column {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  /** How a text without a line of its own to compare it with stands, such as one of a table. */
  readonly alignOf?: (spans: readonly Span[], direction: Direction) => Align | undefined;
  /** How far lines of this size stand apart, if others on the page say it. */
  readonly leading?: (size: number) => number | undefined;
  /** Its lines are stretched to its sides. */
  readonly isJustified?: boolean;
}

type AnyText = Omit<Extract<Block, { kind: 'paragraph' }>, 'kind' | 'continues'>;

/**
 * Puts the blocks of a column in their places: how far in, how far below the one before, and how its lines
 * stand. Gives where the last of them ends.
 */
export function placedIn<B extends Block | Cell['blocks'][number]>(
  blocks: readonly B[],
  columns: readonly Column[],
  columnAt: (box: Box) => number = () => 0,
): { readonly blocks: B[]; readonly bottoms: number[] } {
  const bottoms = columns.map(({ top }) => top);
  const step = (at: number, top: number, bottom: number): number => {
    const above = bottoms[at] ?? top;
    const before = Math.max(0, top - above);
    // Where blocks lie over each other, the room between the next ones makes up for it.
    bottoms[at] = Math.max(top, above) + bottom - top;
    return round(before);
  };
  const text = <T extends AnyText>(own: T): T => {
    const loose = looseOf(own);
    if (loose === undefined) return own;
    if (loose.turn !== undefined) {
      const { box, lineHeight, lines, lineEnds } = loose;
      const plain = { indentStart: 0, indentEnd: 0, firstLine: 0, before: 0, after: 0, tabs: [] };
      const layout: TextLayout = {
        ...{
          box: box.map(round) as unknown as Box,
          ...plain,
          lineHeight: round(lineHeight),
          lines,
        },
        ...(lineEnds === undefined ? {} : { lineEnds }),
      };
      return { ...own, align: 'center', layout };
    }
    const at = columnAt(loose.box);
    const column = columns[at] as Column;
    const { box, lineHeight } = fitted(loose, bottoms[at] ?? column.top, column);
    const { align, ...places } = placedText(loose, own.direction, own.align, column);
    const before = step(at, box[1], box[3]);
    const layout: TextLayout = {
      box: box.map(round) as unknown as Box,
      ...places,
      ...{ before, after: 0, lineHeight: round(lineHeight), lines: loose.lines },
      ...(loose.lineEnds === undefined ? {} : { lineEnds: loose.lineEnds }),
      ...(loose.fill === undefined ? {} : { fill: loose.fill }),
      ...(loose.borders === undefined ? {} : { borders: loose.borders }),
    };
    return { ...own, align, layout };
  };
  const all: readonly Block[] = blocks;
  const placed = all.map((block): Block => {
    switch (block.kind) {
      case 'heading':
        return text(block);
      case 'paragraph':
        return text(block);
      case 'list':
        return {
          ...block,
          items: block.items.map((item) => {
            const loose = looseOf(item);
            if (loose?.textBox === undefined) return text(item);
            const { left, right } = columns[columnAt(loose.box)] as Column;
            const textAt =
              item.direction === 'rtl' ? right - loose.textBox[2] : loose.textBox[0] - left;
            return { ...text(item), textAt: round(textAt) };
          }),
        };
      case 'table': {
        const { layout } = block;
        if (layout === undefined) return block;
        const before = step(columnAt(layout.box), layout.box[1], layout.box[3]);
        return { ...block, layout: { ...layout, before } } satisfies Table;
      }
      case 'picture':
        return block.stands === 'line'
          ? { ...block, before: step(columnAt(block.box), block.box[1], block.box[3]) }
          : block;
      case 'rule': {
        const above = bottoms[columnAt(block.box)] ?? block.box[1];
        return { ...block, before: round(Math.max(0, block.box[1] - above)) };
      }
    }
  });
  return { blocks: placed as B[], bottoms };
}

/** One line is as high as others of its size, unless that leaves no room for the block above it. */
function fitted(loose: LooseText, above: number, { leading }: Column) {
  const [first] = loose.spans;
  if (first === undefined || loose.lines > 1)
    return { box: loose.box, lineHeight: loose.lineHeight };
  const usual = leading?.(first.size) ?? first.size * LEADING;
  const room = (first.baseline - above) / BASELINE;
  const lineHeight = room < usual && room > first.size * 0.85 ? room : usual;
  return { box: boxOfSpans([first], lineHeight), lineHeight };
}

function placedText(
  loose: LooseText,
  direction: Direction,
  said: Align,
  column: Column,
): Pick<TextLayout, 'indentStart' | 'indentEnd' | 'firstLine' | 'tabs'> & {
  readonly align: Align;
} {
  const isRtl = direction === 'rtl';
  const [start, end] = isRtl ? [-column.right, -column.left] : [column.left, column.right];
  const lines = loose.spans.map((span) => ({
    ...span,
    from: (isRtl ? -span.right : span.left) - start,
    to: end - (isRtl ? -span.left : span.right),
  }));
  const [first, ...others] = lines;
  if (first === undefined)
    return { align: said, indentStart: 0, indentEnd: 0, firstLine: 0, tabs: [] };
  const align =
    loose.places.length > 0
      ? 'start'
      : (column.alignOf?.(loose.spans, direction) ??
        alignIn(lines, said, end - start, column.isJustified === true));
  const from = Math.min(...(others.length > 0 ? others : lines).map((line) => line.from));
  const to = Math.min(...lines.map((line) => line.to));
  const tabs = tabsOf(loose.places, isRtl, start, end - start);
  if (align === 'center') {
    // Its middle stands where it stood, also where that is not the middle of the column.
    const off = lines.reduce((sum, line) => sum + line.from - line.to, 0) / lines.length;
    const isMiddle = Math.abs(off) < Math.max(first.size * 0.5, 2);
    return {
      ...{ align, firstLine: 0, tabs },
      indentStart: isMiddle ? 0 : round(Math.max(0, off)),
      indentEnd: isMiddle ? 0 : round(Math.max(0, -off)),
    };
  }
  if (align === 'end')
    return {
      ...{ align, firstLine: 0, tabs },
      indentStart: 0,
      indentEnd: round(Math.abs(to) < 1 ? 0 : to),
    };
  // The words of the next line had no room in this one: the paragraph ends between these two places.
  const room = Math.min(
    ...lines.map((line, at) => {
      const next = lines[at + 1];
      return next === undefined ? Infinity : line.to - next.first - line.size * 0.25;
    }),
  );
  const isAtEnd = align === 'justify' ? Math.abs(to) < 1 : room < 0 || lines.length === 1;
  return {
    align,
    indentStart: near(from),
    indentEnd: isAtEnd ? 0 : round(align === 'justify' ? to : Math.max(0, (room + to) / 2)),
    firstLine: near(first.from - from),
    tabs,
  };
}
const near = (value: number) => (Math.abs(value) < 0.3 ? 0 : round(value));

const areEven = (places: readonly number[]) => Math.max(...places) - Math.min(...places) < 1;

/** How lines stand between the sides of their column. */
function alignIn(
  lines: readonly { readonly from: number; readonly to: number; readonly size: number }[],
  said: Align,
  width: number,
  isJustified: boolean,
): Align {
  const size = lines[0]?.size ?? 0;
  const slack = Math.max(size * 0.5, 2);
  const isBeside = lines.some(({ from }) => from > size);
  const [least, most] = [
    Math.min(...lines.map(({ from }) => from)),
    Math.max(...lines.map(({ from }) => from)),
  ];
  if (isBeside && lines.every(({ from, to }) => Math.abs(from - to) < slack))
    // Lines that all begin at one place stand there.
    return lines.length > 1 && most - least < 1 ? (said === 'center' ? 'start' : said) : 'center';
  const isEnd = lines.every(({ from, to }) => Math.abs(to) < slack && from > size * 2);
  if (isEnd && (lines.length === 1 ? least > width * 0.3 : most - least > 1)) return 'end';
  // Also away from the side of the column, as the names at the left of a chart. A justified text begins at one
  // place, but for its first line, and its last line is seldom full.
  const isFlush =
    lines.length > 1 &&
    most - least > size &&
    areEven(lines.map(({ to }) => to)) &&
    (lines.length === 2 ? least > size : !areEven(lines.slice(1).map(({ from }) => from)));
  if (isFlush) return 'end';
  const ends = lines.slice(0, -1).map(({ to }) => to);
  const isEven = ends.length > 0 && areEven(ends);
  if (isEven && (isJustified || ends.length > 3)) return 'justify';
  return lines.length > 1 && said === 'center' ? 'center' : 'start';
}

/** Whether most lines that others follow end at one place. */
export function isStretched(texts: readonly (readonly Span[])[], isRtl: boolean): boolean {
  const ends = texts.flatMap((spans) =>
    spans.slice(0, -1).map(({ left, right }) => (isRtl ? -left : right)),
  );
  const counts = new Map<number, number>();
  for (const end of ends) counts.set(Math.round(end), (counts.get(Math.round(end)) ?? 0) + 1);
  const [main] = [...counts].toSorted(([, a], [, b]) => b - a)[0] ?? [];
  if (main === undefined || ends.length < 3) return false;
  return ends.filter((end) => Math.abs(end - main) < 1.2).length > ends.length * 0.7;
}

function tabsOf(
  places: readonly PlacedTab[],
  isRtl: boolean,
  start: number,
  width: number,
): TabStop[] {
  let last = -Infinity;
  return places.map(({ left, right, leader, isEnd }): TabStop => {
    const [from, to] = (isRtl ? [-right, -left] : [left, right]).map((x) => x - start) as [
      number,
      number,
    ];
    const [middle, isAtEnd] = [(from + to) / 2, Math.abs(width - to) < 1.5];
    const [at, align]: [number, TabStop['align']] =
      isEnd === true
        ? [to, 'start']
        : isAtEnd
          ? [Math.max(to, width), 'end']
          : Math.abs(middle - width / 2) < 1.5
            ? [middle, 'center']
            : [from, 'start'];
    // Stops go up, also where the text of a page does not.
    last = Math.max(round(at), last + 0.5);
    return { at: last, align, ...(leader === undefined ? {} : { leader }) };
  });
}
