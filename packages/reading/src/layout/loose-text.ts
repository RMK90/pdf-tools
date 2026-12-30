import { BASELINE, type Block, type Cell, type Run, type TextLayout } from '../blocks.ts';
import type { Cluster } from '../clusters.ts';
import type { Direction } from '../direction.ts';
import type { Box } from '../letter.ts';
import { firstWord, isInk, lettersIn, styleOf, type Line } from './lines.ts';
import { around, boxOf, sizeKey } from './parts.ts';
import type { PlacedTab, TextOfLines } from './runs.ts';

/**
 * Where a paragraph stands on its page, before anyone knows its column. It goes with its block as "layout"
 * until "place.ts" puts the block in its column. All places are counted from the left and the top of the page.
 */
export interface LooseText extends TextLayout {
  readonly isLoose: true;
  readonly spans: readonly Span[];
  readonly places: readonly PlacedTab[];
  /** In the cell of a table: it runs up or down the page. Its box is that on the page, and its lines are not. */
  readonly turn?: 90 | 270;
  /** Where the text begins after the label of an item. */
  readonly textBox?: Box;
}
export interface Span {
  readonly left: number;
  readonly right: number;
  readonly baseline: number;
  readonly size: number;
  /** How wide its first word is: the line before may have had room for less. */
  readonly first: number;
}

/** Of the size. What most fonts ask for from one line to the next. */
export const LEADING = 1.15;

export function looseText(
  lines: readonly Line[],
  { tabs: places, lineEnds }: Pick<TextOfLines, 'tabs' | 'lineEnds'>,
  textBox?: Box,
): LooseText {
  const spans = lines.map((line): Span => {
    const [left, , right] = around(lettersIn(line).filter(isInk).map(boxOf));
    const [from, , to] = around(firstWord(line).map(boxOf));
    return { left, right, baseline: line.baseline, size: line.size, first: to - from };
  });
  const lineHeight = heightOf(spans);
  return {
    isLoose: true,
    spans,
    places,
    ...(textBox === undefined ? {} : { textBox }),
    box: boxOfSpans(spans, lineHeight),
    ...{ indentStart: 0, indentEnd: 0, firstLine: 0, before: 0, after: 0 },
    lineHeight,
    lines: lines.length,
    ...(lineEnds === undefined ? {} : { lineEnds }),
    tabs: [],
  };
}

export const boxOfSpans = (spans: readonly Span[], lineHeight: number): Box => [
  Math.min(...spans.map(({ left }) => left)),
  (spans[0]?.baseline ?? 0) - lineHeight * BASELINE,
  Math.max(...spans.map(({ right }) => right)),
  (spans.at(-1)?.baseline ?? 0) + lineHeight * (1 - BASELINE),
];

/** From line to line. All of them together are as high as on the page. */
function heightOf(spans: readonly Span[]): number {
  let [sum, count] = [0, 0];
  for (const [at, { baseline, size }] of spans.entries()) {
    const step = baseline - (spans[at - 1]?.baseline ?? Infinity);
    if (step > size * 0.5) [sum, count] = [sum + step, count + 1];
  }
  return count > 0 ? sum / count : Math.max(...spans.map(({ size }) => size), 1) * LEADING;
}

/** Undefined for a text whose layout is not wanted. */
export const looseOf = (block: { readonly layout?: TextLayout }): LooseText | undefined =>
  block.layout !== undefined && 'isLoose' in block.layout ? (block.layout as LooseText) : undefined;

/** How the label of an item looks. */
export function labelRunOf(letters: readonly Cluster[], text: string, direction: Direction): Run {
  const [first] = letters.filter(isInk);
  if (first === undefined)
    return { text, direction, size: 1, isBold: false, isItalic: false, colour: '000000' };
  const { isBold, isItalic, colour, look } = styleOf(first);
  return {
    ...{ text, direction, size: sizeKey(first.size), isBold, isItalic, colour },
    ...(look?.font === undefined ? {} : { font: look.font }),
  };
}

interface AnyText {
  readonly layout?: TextLayout;
  readonly runs: readonly Run[];
}

/** All texts of a block, each with its place if the layout is wanted. */
export function textsIn(blocks: readonly (Block | Cell['blocks'][number])[]): readonly AnyText[] {
  return blocks.flatMap((block): readonly AnyText[] => {
    if (block.kind === 'list') return block.items;
    return block.kind === 'heading' || block.kind === 'paragraph' ? [block] : [];
  });
}
