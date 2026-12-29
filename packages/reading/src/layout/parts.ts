import type { Cluster } from '../clusters.ts';
import type { Box, Letter } from '../letter.ts';

/** What a page is made of, before anyone knows what is a paragraph. The engine gives it. */
export interface PageParts {
  readonly width: number;
  readonly height: number;
  readonly letters: readonly StyledLetter[];
  /** Thin boxes: the lines around the cells of a table, or under a heading. */
  readonly rules: readonly Box[];
  /** Small filled shapes: some programs draw the dots of a list so, and they are no letters then. */
  readonly dots: readonly Box[];
  readonly pictures: readonly PlacedPicture[];
  readonly tags?: Tag;
  /** Whether it has fields to fill in. */
  readonly hasFields: boolean;
}

export interface StyledLetter extends Letter {
  readonly isBold: boolean;
  readonly isItalic: boolean;
  /** Six digits as in "1f4e79". */
  readonly colour: string;
  /**
   * Of text that was read from a picture, whose order is known: the number of its word on the page, and its
   * own in that word.
   */
  readonly read?: { readonly word: number; readonly letter: number };
}

export interface PlacedPicture {
  readonly picture: number;
  readonly box: Box;
  readonly description?: string;
}

/** A tag of the file with what it holds, in the order of the file. A line of text is only a place. */
export interface Tag {
  /** As the standard calls it: "P", "H1", "Table". */
  readonly name: string;
  readonly children: readonly TagChild[];
  readonly columnSpan?: number;
  readonly rowSpan?: number;
}
export type TagChild = Tag | Box | PlacedPicture;

export const isTag = (child: TagChild): child is Tag => 'name' in child;
export const isPicture = (child: TagChild): child is PlacedPicture => 'picture' in child;

export const around = (boxes: readonly Box[]): Box => {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const box of boxes) {
    [left, top] = [Math.min(left, box[0]), Math.min(top, box[1])];
    [right, bottom] = [Math.max(right, box[2]), Math.max(bottom, box[3])];
  }
  return [left, top, right, bottom];
};

export const boxOf = ({ left, top, right, bottom }: Cluster): Box => [left, top, right, bottom];

/** Whether the middle of a letter is in the box. */
export function holds([left, top, right, bottom]: Box, letter: Cluster, slack = 0.5): boolean {
  const [x, y] = [(letter.left + letter.right) / 2, (letter.top + letter.bottom) / 2];
  return x >= left - slack && x <= right + slack && y >= top - slack && y <= bottom + slack;
}

export const holdsBox = (outer: Box, [left, top, right, bottom]: Box): boolean => {
  const [x, y] = [(left + right) / 2, (top + bottom) / 2];
  return x >= outer[0] && x <= outer[2] && y >= outer[1] && y <= outer[3];
};

export function mostCommon<T>(all: Iterable<T>): T | undefined {
  const counts = new Map<T, number>();
  let best: T | undefined;
  for (const one of all) counts.set(one, (counts.get(one) ?? 0) + 1);
  for (const [one, count] of counts)
    if (best === undefined || count > (counts.get(best) ?? 0)) best = one;
  return best;
}
/** Sizes that differ by less are one, since programs round them in their own ways. */
export const sizeKey = (size: number): number => Math.max(0.5, Math.round(size * 2) / 2);
