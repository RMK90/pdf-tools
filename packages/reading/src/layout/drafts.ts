import type { PictureBlock, Table } from '../blocks.ts';
import type { Box } from '../letter.ts';
import type { Line } from './lines.ts';

/** A piece of a page before its lines are written as runs, and before it is known what is a heading. */
export type Draft = TextDraft | ObjectDraft;

export interface TextDraft {
  readonly kind: 'text';
  readonly lines: Line[];
  /** What its label is, and how many letters of the first line belong to it. */
  readonly label?: string;
  readonly leave?: number;
  /** What the tags say it is. */
  readonly says?: 'heading' | 'item' | 'paragraph';
  readonly level?: number;
  readonly depth?: number;
  /** Whether its last line leaves no room that the next word would have filled. */
  isFull: boolean;
  /** From where to where the lines around it reach, in the direction in which it is read. */
  edges?: Edges;
}
export type Edges = readonly [start: number, end: number];

export interface ObjectDraft {
  readonly kind: 'object';
  readonly block: Table | PictureBlock;
  readonly box: Box;
}
