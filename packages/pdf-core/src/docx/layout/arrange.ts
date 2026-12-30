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

/**
 * Text in Word runs from the top to the bottom, so of two blocks beside each other one cannot stand in it.
 * The larger one does, and text before a picture (docs/tools/docx.md, "Places"). Nor can a text that reaches
 * over the edge of its page, which would go to the next one.
 */
export function arrange(given: readonly Block[], height = Infinity): Arranged {
  const blocks = given.flatMap(inRows);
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
  const apart = new Set<Block>();
  for (const { block, box } of placed.toSorted(
    (one, other) => rank(one) - rank(other) || area(other.box) - area(one.box),
  )) {
    const isOver =
      (block.kind === 'heading' || block.kind === 'paragraph') &&
      !isGoingOn(block) &&
      (box[1] < 0 || box[3] > height);
    if (isOver || standing.some((other) => lap(box, other))) apart.add(block);
    else standing.push(box);
  }
  const topOf = (block: Block) =>
    block.kind === 'picture' || block.kind === 'rule' ? block.box[1] : (boxOf(block)?.[1] ?? 0);
  const running = blocks
    .filter((block) => !apart.has(block))
    .toSorted((one, other) => topOf(one) - topOf(other));
  // Many small laps, one after the other, would push a page over its end.
  let y = -Infinity;
  for (const block of running) {
    const box = boxOf(block);
    if (box === undefined) continue;
    const top = Math.max(y, box[1]);
    if (top - box[1] > MOST && block.kind !== 'table') apart.add(block);
    else y = top + box[3] - box[1];
  }
  return {
    inFlow: running.filter((block) => !apart.has(block)),
    apart: blocks.filter((block) => apart.has(block)),
  };
}

/** Of its column. Beside such a picture there is no room for a text. */
const WHOLE = 0.8;

/**
 * A picture that fills its column and has no text of it at its side stands between the texts. The reader sees
 * the text of the next column beside it. Word would push what is below such a picture down a second time.
 */
export function alone(blocks: readonly Block[], [left, right]: readonly [number, number]): Block[] {
  return blocks.map((block) => {
    if (block.kind !== 'picture' || block.stands !== 'beside') return block;
    const { box } = block;
    const isFree = blocks.every((other) => {
      const own = other === block ? undefined : boxOf(other);
      return own === undefined || !lap(box, own);
    });
    const isWhole = Math.min(right, box[2]) - Math.max(left, box[0]) > (right - left) * WHOLE;
    return isWhole && isFree ? { ...block, stands: 'line' as const } : block;
  });
}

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

const needsPlace = (block: Block) => block.kind !== 'rule' && block.kind !== 'picture';
const isGoingOn = (block: Block) =>
  (block.kind === 'paragraph' && block.continues === true) ||
  (block.kind === 'table' && block.layout?.continues !== undefined);

/** A picture that text stands beside, or on. */
export const behind = (block: PictureBlock): PictureBlock =>
  block.stands === 'over' ? block : { ...block, stands: 'behind' };
