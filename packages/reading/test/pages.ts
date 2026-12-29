import { expect } from 'vitest';
import {
  blocksProblems,
  readBlocks,
  textOfBlock,
  type Block,
  type DocumentBlocks,
  type PageParts,
  type StyledLetter,
} from '../src/index.ts';

/** Pages made by hand, for the tests of the layout. */
export type Box = readonly [left: number, top: number, right: number, bottom: number];

/** Letters ten points wide and high, from the left or, for Arabic, from the right edge at 500. */
export function line(
  text: string,
  top: number,
  from = 0,
  isRtl = false,
  look: Partial<StyledLetter> = {},
): StyledLetter[] {
  const size = look.size ?? 10;
  return Array.from(text).map((letter, at): StyledLetter => {
    const left = isRtl ? 500 - from - (at + 1) * size : from + at * size;
    return {
      text: letter,
      left,
      right: left + size,
      top,
      bottom: top + size,
      baseline: top + size * 0.8,
      size,
      turn: 0,
      isFirst: at === 0,
      isBold: false,
      isItalic: false,
      colour: '000000',
      ...look,
    };
  });
}
export const page = (letters: StyledLetter[], more: Partial<PageParts> = {}): PageParts => ({
  width: 500,
  height: 800,
  letters,
  rules: [],
  dots: [],
  pictures: [],
  hasFields: false,
  ...more,
});
const PICTURE = { type: 'image/png', bytes: new Uint8Array([1]), width: 1, height: 1 } as const;
export function read(...pages: PageParts[]): DocumentBlocks {
  const document = readBlocks(pages, new Map([[0, PICTURE]]));
  expect(blocksProblems(document)).toEqual([]);
  return document;
}
export const blocksOf = (...pages: PageParts[]): Block[] =>
  read(...pages).pages.flatMap(({ sections }) => sections.flatMap(({ blocks }) => [...blocks]));
export const said = (block: Block): string =>
  block.kind === 'list'
    ? block.items
        .map((item) => `item ${item.label} ${item.runs.map(({ text }) => text).join('')}`)
        .join('\n')
    : block.kind === 'table'
      ? `table ${block.rows.map((row) => row.map(({ blocks }) => blocks.map(textOfBlock).join('/')).join(' | ')).join('\n')}`
      : block.kind === 'picture'
        ? 'picture'
        : `${block.kind}: ${textOfBlock(block)}`;
export const texts = (...pages: PageParts[]) => blocksOf(...pages).map(said);
