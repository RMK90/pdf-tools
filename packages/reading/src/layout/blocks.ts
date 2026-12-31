import type { Block, Cell, Heading, List, ListItem, Paragraph, Table } from '../blocks.ts';
import type { Direction } from '../direction.ts';
import type { TextDraft } from './drafts.ts';
import { numbersInList, plainLabel } from './labels.ts';
import { isRtlText, lettersIn, startOf, type Line } from './lines.ts';
import { boxOf } from './parts.ts';
import { labelRunOf, looseText } from './loose-text.ts';
import { onRows } from './one-row.ts';
import { alignOf } from './paragraphs.ts';
import { isPlacedText, textOfLines } from './runs.ts';

/** An item before it is known which list it belongs to. */
export interface Item extends Omit<ListItem, 'depth' | 'number'> {
  readonly kind: 'item';
  /** Undefined if only its place says how deep it is. */
  readonly depth?: number;
  /** Where it begins, from the edge at which its column begins. */
  readonly start: number;
  readonly size: number;
}
export type LooseBlock = Block | Item;

export const directionOf = (isRtl: boolean): Direction => (isRtl ? 'rtl' : 'ltr');

/** Undefined if there is nothing in it but its label. */
export function blockOf(given: TextDraft): Heading | Paragraph | Item | undefined {
  const isPlaced = isPlacedText(given.lines);
  const draft = isPlaced ? { ...given, lines: onRows(given.lines) } : given;
  const { lines, label, leave = 0, says, level = 1, depth } = draft;
  const [first] = lines;
  if (first === undefined) return undefined;
  const isRtl = isRtlText(lines.flatMap(lettersIn), first.isRtl);
  const direction = directionOf(isRtl);
  const align = alignOf(draft, isRtl);
  const layoutOf = (own: ReturnType<typeof textOfLines>) =>
    isPlaced ? { layout: looseText(lines, own) } : {};
  if (says === 'heading') {
    const own = textOfLines(lines, direction);
    const { runs } = own;
    return runs.length === 0
      ? undefined
      : { kind: 'heading', direction, align, runs, level: levelFrom(level), ...layoutOf(own) };
  }
  if (label !== undefined && says !== 'paragraph') {
    const own = textOfLines(lines, direction, leave);
    const { runs, first: text } = own;
    if (runs.length > 0)
      return {
        kind: 'item',
        direction,
        align: align === 'justify' ? align : 'start',
        runs,
        label: plainLabel(label),
        ...(depth === undefined ? {} : { depth }),
        start: startOf(first) - (draft.edges?.[0] ?? startOf(first)),
        size: first.size,
        ...(isPlaced && text !== undefined
          ? {
              layout: looseText(lines, own, boxOf(text)),
              labelRun: labelRunOf(lettersIn(first), plainLabel(label), direction),
            }
          : {}),
      };
  }
  const own = textOfLines(lines, direction);
  return own.runs.length === 0
    ? undefined
    : { kind: 'paragraph', direction, align, runs: own.runs, ...layoutOf(own) };
}

export const levelFrom = (level: number) => Math.min(Math.max(level, 1), 6) as Heading['level'];

/** Items that follow each other are one list. */
export function withLists(blocks: readonly LooseBlock[]): Block[] {
  const out: Block[] = [];
  for (let at = 0; at < blocks.length;) {
    const one = blocks[at] as LooseBlock;
    if (one.kind !== 'item') {
      out.push(one);
      at++;
      continue;
    }
    const items: Item[] = [];
    for (let next = blocks[at]; next?.kind === 'item'; next = blocks[++at]) items.push(next);
    out.push(listOf(items));
  }
  return out;
}

function listOf(items: readonly Item[]): List {
  const depths = depthsOf(items);
  /** Numbers follow each other on one level, whatever stands between them on a deeper one. */
  const numbers = new Map<number, ListItem['number']>();
  for (const depth of new Set(depths)) {
    const own = items.flatMap((_, at) => (depths[at] === depth ? [at] : []));
    const read = numbersInList(own.map((at) => items[at]?.label ?? ''));
    for (const [nth, at] of own.entries()) numbers.set(at, read[nth]);
  }
  const rtl = items.filter(({ direction }) => direction === 'rtl').length;
  return {
    kind: 'list',
    direction: directionOf(rtl * 2 >= items.length),
    items: items.map(({ direction, align, runs, label, layout, labelRun }, at) => {
      const number = numbers.get(at);
      return {
        direction,
        align,
        runs,
        label,
        depth: depths[at] ?? 0,
        ...(number === undefined ? {} : { number }),
        ...(layout === undefined ? {} : { layout }),
        ...(labelRun === undefined ? {} : { labelRun }),
      };
    }),
  };
}

/** An item that begins further in than the one before is a level deeper. */
function depthsOf(items: readonly Item[]): number[] {
  const open: number[] = [];
  return items.map(({ depth, start, size }) => {
    if (depth !== undefined) return depth;
    while (open.length > 1 && start < (open.at(-1) ?? 0) - size * 0.6) open.pop();
    if (open.length === 0) open.push(start);
    else if (start > (open.at(-1) ?? 0) + size * 0.9) open.push(start);
    else if (open.length === 1) open[0] = Math.min(open[0] ?? start, start);
    return open.length - 1;
  });
}

/** Of a table, also what stands in its cells is one list where items follow each other. */
export function cellBlocks(drafts: readonly TextDraft[]): Cell['blocks'] {
  const loose = drafts.map(blockOf).filter((block) => block !== undefined);
  return withLists(loose).filter((block): block is Exclude<Block, Table> => block.kind !== 'table');
}

export const isRtlTable = (lines: readonly Line[], isRtlPage: boolean): boolean =>
  isRtlText(lines.flatMap(lettersIn), isRtlPage);
