import type { Block, Box, ListItem, PictureBlock } from '@pdf-tools/reading';
import { boxOf } from './plan.ts';

export interface Arranged {
  /** One below the other. */
  readonly inFlow: readonly Block[];
  /** Beside one of these, or on it. Each gets its own place on the page. */
  readonly apart: readonly Block[];
}

/** The room of a line is a little higher than its letters, so near lines may overlap by so much. */
const [LEAST, MOST] = [2.5, 6];
const lap = ([, top, , bottom]: Box, [, up, , down]: Box) =>
  Math.min(bottom, down) - Math.max(top, up) >
  Math.min(MOST, Math.max(LEAST, 0.25 * Math.min(bottom - top, down - up)));

/** In points. Word would give such a line two. */
const isWider = ([left, , right]: Box, width: number) => left < -1 || right > width + 1;

/**
 * Text in Word runs from the top to the bottom, so of two blocks beside each other one cannot stand in it.
 * The larger one does, and text before a picture (docs/tools/docx.md, "Places"). Nor can a text that reaches
 * over the edge of its page, which would go to the next one, or a line that reaches over its side.
 */
export function arrange(
  given: readonly Block[],
  /** Of the page. */
  [width, height]: readonly [number, number] = [Infinity, Infinity],
  /** What lies behind the text of the page, without its paper. */
  drawings: readonly Box[] = [],
  /** Where Word is on the page, and where its text ends. */
  [from, until]: readonly [number, number] = [-Infinity, Infinity],
): Arranged {
  const own = arrangedWith(given.flatMap(inRows), [width, height], drawings);
  if (endOf(own.inFlow, from) <= until) return own;
  // Laps that nobody sees one by one add up. Then each block counts as high as Word makes it.
  return arrangedWith(given.flatMap(inItems), [width, height], drawings, from);
}

/** Where Word ends, with every line as high as it makes it. */
const endOf = (blocks: readonly Block[], from: number): number =>
  blocks.reduce((y, block) => {
    const box = boxOf(block);
    if (box === undefined) return y;
    const texts = block.kind === 'list' ? block.items : 'runs' in block ? [block] : [];
    if (texts.length === 0) return Math.max(y, box[1]) + box[3] - box[1];
    return texts.reduce(
      (end, { layout }) =>
        layout === undefined
          ? end
          : Math.max(end, layout.box[1]) + layout.lines * layout.lineHeight,
      y,
    );
  }, from);

function arrangedWith(
  blocks: readonly Block[],
  [width, height]: readonly [number, number],
  drawings: readonly Box[],
  /** Where Word is on the page, if its own heights count. Otherwise those of the page do. */
  from?: number,
): Arranged {
  const placed = blocks.flatMap((block, at) => {
    const box = boxOf(block);
    return box === undefined ? [] : [{ block, at, box }];
  });
  // On a page that says nothing about places, the order is all there is.
  if (blocks.some((block) => needsPlace(block) && boxOf(block) === undefined))
    return { inFlow: blocks, apart: [] };
  const area = ([left, top, right, bottom]: Box) => (right - left) * (bottom - top);
  const rank = ({ block, at }: (typeof placed)[number]) =>
    at === 0 && isGoingOn(block) ? 0 : block.kind === 'picture' ? 2 : 1;
  const standing: Box[] = [];
  const apart = new Set<Block>(
    labelsOn(
      drawings,
      placed.map(({ block }) => block),
    ),
  );
  for (const { block, box } of placed.toSorted(
    (one, other) => rank(one) - rank(other) || area(other.box) - area(one.box),
  )) {
    if (apart.has(block)) continue;
    const isOver =
      (block.kind === 'heading' || block.kind === 'paragraph') &&
      !isGoingOn(block) &&
      (box[1] < 0 || box[3] > height || (block.layout?.lines === 1 && isWider(box, width)));
    if (isOver || standing.some((other) => lap(box, other))) apart.add(block);
    else standing.push(box);
  }
  const topOf = (block: Block) =>
    block.kind === 'picture' || block.kind === 'rule' ? block.box[1] : (boxOf(block)?.[1] ?? 0);
  const running = blocks
    .filter((block) => !apart.has(block))
    .toSorted((one, other) => topOf(one) - topOf(other));
  // What was drawn first lies under the others, wherever it stands on the page.
  const under = blocks.filter((block) => isUnder(block) && !apart.has(block)).values();
  for (const [at, block] of running.entries())
    if (isUnder(block)) running[at] = under.next().value ?? block;
  // Many small laps, one after the other, would push a page over its end.
  let y = from ?? -Infinity;
  for (const block of running) {
    const box = boxOf(block);
    if (box === undefined) continue;
    const top = Math.max(y, box[1]);
    if (top - box[1] > MOST && block.kind !== 'table' && !isGoingOn(block)) apart.add(block);
    else y = from === undefined ? top + box[3] - box[1] : endOf([block], y);
  }
  return {
    inFlow: running.filter((block) => !apart.has(block)),
    apart: blocks.filter((block) => apart.has(block)),
  };
}

/**
 * The words of a chart or a plan. Each stands a little higher or lower than the ones at its side, so lines of
 * text would push each other out of their places.
 */
function labelsOn(drawings: readonly Box[], blocks: readonly Block[]): Block[] {
  const labels = blocks.flatMap((block) => {
    if (block.kind !== 'paragraph' && block.kind !== 'heading') return [];
    const { layout } = block;
    return layout === undefined || layout.lines > 1 || isGoingOn(block)
      ? []
      : [{ block, box: layout.box }];
  });
  return drawings.flatMap(([left, top, right, bottom]) => {
    const own = labels.filter(
      ({ box }) => box[0] > left && box[1] > top && box[2] < right && box[3] < bottom,
    );
    const isBeside = (one: Box, other: Box) =>
      (one[2] <= other[0] || other[2] <= one[0]) &&
      Math.min(one[3], other[3]) - Math.max(one[1], other[1]) > 0.5;
    return own
      .filter(({ box }) => own.some((other) => isBeside(box, other.box)))
      .map(({ block }) => block);
  });
}

/** A picture that ends so close to the edge of its page has no room in the text: Word wants some below it. */
const AT_EDGE = 12;
/** Of its column. Beside such a picture there is no room for a text. */
const WHOLE = 0.8;

/**
 * A picture that fills its column and has no text of it at its side stands between the texts. The reader sees
 * the text of the next column beside it. Word would push what is below such a picture down a second time.
 * No text flows around a smaller one either: Word would break the line below that touches it. Only a text of
 * several lines does that reaches over it: any other has its place, and Word would break it for want of room.
 */
export function alone(
  blocks: readonly Block[],
  [left, right]: readonly [number, number],
  height = Infinity,
): Block[] {
  return blocks.map((block) => {
    if (block.kind !== 'picture') return block;
    if (block.stands === 'line')
      return block.box[3] > height - AT_EDGE || blocks.some((other) => isOn(other, block))
        ? behind(block)
        : block;
    if (block.stands !== 'beside') return block;
    const { box } = block;
    const isFree = blocks.every((other) => {
      const own = other === block ? undefined : boxOf(other);
      return own === undefined || !lap(box, own);
    });
    const hasTextAround = blocks.some((other) => {
      const texts = other.kind === 'list' ? other.items : [other];
      return texts.some((text) => {
        const layout = 'runs' in text ? text.layout : undefined;
        if (layout === undefined || layout.lines < 2 || !lap(box, layout.box)) return false;
        return Math.min(box[2], layout.box[2]) - Math.max(box[0], layout.box[0]) > 1;
      });
    });
    const isWhole = Math.min(right, box[2]) - Math.max(left, box[0]) > (right - left) * WHOLE;
    if (!isFree) return hasTextAround ? block : behind(block);
    return isWhole && box[3] <= height - AT_EDGE
      ? { ...block, stands: 'line' as const }
      : behind(block);
  });
}

/** Whether one is drawn on the other, and hangs. In the text, that one would cover it. */
const isOn = (block: Block, { box, layer = 0 }: PictureBlock) =>
  block.kind === 'picture' &&
  block.stands === 'behind' &&
  (block.layer ?? 0) > layer &&
  lap(block.box, box);

/** The items of a list can stand beside each other, too. Then it is one list after the other. */
function inRows(block: Block): readonly Block[] {
  if (block.kind !== 'list') return [block];
  const lists: ListItem[][] = [];
  let bottom = Infinity;
  for (const item of block.items) {
    const [, top = bottom, , end = bottom] = item.layout?.box ?? [];
    const last = lists.at(-1);
    if (last === undefined || top < bottom - 2 * MOST) lists.push([item]);
    else last.push(item);
    bottom = end;
  }
  return lists.length < 2 ? [block] : lists.map((items) => ({ ...block, items }));
}

/** Each item by itself, so that one alone can get its place. */
const inItems = (block: Block): readonly Block[] =>
  block.kind === 'list' ? block.items.map((item) => ({ ...block, items: [item] })) : [block];

const needsPlace = (block: Block) => block.kind !== 'rule' && block.kind !== 'picture';
const isUnder = (block: Block) => block.kind === 'picture' && block.stands === 'behind';
const isGoingOn = (block: Block) =>
  (block.kind === 'paragraph' && block.continues === true) ||
  (block.kind === 'table' && block.layout?.continues !== undefined);

/** A picture that text stands beside, or on. */
export const behind = (block: PictureBlock): PictureBlock =>
  block.stands === 'over' ? block : { ...block, stands: 'behind' };
