import type { Block, Box, PictureBlock } from '@pdf-tools/reading';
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
 * The larger one does, and text before a picture (docs/tools/docx.md, "Places").
 */
export function arrange(blocks: readonly Block[]): Arranged {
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
    if (standing.some((other) => lap(box, other))) apart.add(block);
    else standing.push(box);
  }
  const topOf = (block: Block) =>
    block.kind === 'picture' || block.kind === 'rule' ? block.box[1] : (boxOf(block)?.[1] ?? 0);
  return {
    inFlow: blocks.filter((block) => !apart.has(block)).toSorted((a, b) => topOf(a) - topOf(b)),
    apart: blocks.filter((block) => apart.has(block)),
  };
}

const needsPlace = (block: Block) => block.kind !== 'rule' && block.kind !== 'picture';
const isGoingOn = (block: Block) =>
  (block.kind === 'paragraph' && block.continues === true) ||
  (block.kind === 'table' && block.layout?.continues !== undefined);

/** A picture that text stands beside, or on. */
export const behind = (block: PictureBlock): PictureBlock => ({ ...block, stands: 'behind' });
