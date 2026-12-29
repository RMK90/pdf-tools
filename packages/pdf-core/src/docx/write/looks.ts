import type { Block, DocumentBlocks, Run } from '@pdf-tools/reading';
import { mark, type RunProperties } from './xml.ts';

/** How a run looks, as far as Word is told. */
export interface Look {
  readonly size: number;
  readonly isBold: boolean;
  readonly isItalic: boolean;
  readonly colour: string;
}

/**
 * What most of the text looks like, and most of the headings of each level. It goes into the styles, and a
 * run says only what differs. So whoever changes a style in Word changes the whole document.
 */
export interface Looks {
  readonly body: Look;
  /** By level, from 1. A level that the document does not have is left out. */
  readonly headings: ReadonlyMap<number, Look>;
}

const PLAIN: Look = { size: 11, isBold: false, isItalic: false, colour: '000000' };

/** Word knows half points, from half a point to 1,638. */
export const halfPoints = (size: number): number =>
  Math.min(3276, Math.max(1, Math.round(size * 2)));

/** Light letters stood on a dark ground, which a Word file does not get. On white, nobody would see them. */
export function onWhite(colour: string): string {
  const [red = 0, green = 0, blue = 0] = [0, 2, 4].map((at) =>
    Number.parseInt(colour.slice(at, at + 2), 16),
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 200 ? '000000' : colour;
}

const lookOf = ({ size, isBold, isItalic, colour }: Run): Look => ({
  size: halfPoints(size) / 2,
  isBold,
  isItalic,
  colour: onWhite(colour),
});

function mostCommon(runs: readonly Run[], isBody: boolean): Look | undefined {
  const counts = new Map<string, { look: Look; letters: number }>();
  for (const run of runs) {
    const own = lookOf(run);
    // Ordinary text is neither bold nor slanted, even where most of a short document is.
    const look = isBody ? { ...own, isBold: false, isItalic: false } : own;
    const key = JSON.stringify(look);
    const known = counts.get(key) ?? { look, letters: 0 };
    known.letters += run.text.trim().length;
    counts.set(key, known);
  }
  return [...counts.values()].sort((a, b) => b.letters - a.letters)[0]?.look;
}

export function looksOf({ pages }: DocumentBlocks): Looks {
  const body: Run[] = [];
  const headings = new Map<number, Run[]>();
  const visit = (block: Block) => {
    if (block.kind === 'paragraph') body.push(...block.runs);
    if (block.kind === 'list') body.push(...block.items.flatMap(({ runs }) => runs));
    if (block.kind === 'table')
      for (const cell of block.rows.flat()) for (const own of cell.blocks) visit(own);
    if (block.kind === 'heading')
      headings.set(block.level, [...(headings.get(block.level) ?? []), ...block.runs]);
  };
  for (const { sections } of pages)
    for (const { blocks } of sections) for (const block of blocks) visit(block);
  return {
    body: mostCommon(body, true) ?? PLAIN,
    headings: new Map(
      [...headings].map(([level, runs]) => [level, mostCommon(runs, false) ?? PLAIN] as const),
    ),
  };
}

/**
 * What a run says about its look beside its style. Bold, italic and size have twins for Arabic letters
 * (bCs, iCs, szCs): Word takes those alone in a run from right to left.
 */
export function lookProperties(run: Run | Look, style: Look | undefined): RunProperties {
  const [own, base] = ['text' in run ? lookOf(run) : run, style ?? PLAIN];
  const onOff = (is: boolean, was: boolean, name: string) =>
    is === was ? '' : is ? mark(name) : mark(name, '0');
  const half = halfPoints(own.size);
  const isOther = style === undefined || half !== halfPoints(base.size);
  return {
    b: onOff(own.isBold, base.isBold, 'b'),
    bCs: onOff(own.isBold, base.isBold, 'bCs'),
    i: onOff(own.isItalic, base.isItalic, 'i'),
    iCs: onOff(own.isItalic, base.isItalic, 'iCs'),
    color: own.colour === base.colour ? '' : mark('color', own.colour),
    sz: isOther ? mark('sz', half) : '',
    szCs: isOther ? mark('szCs', half) : '',
  };
}
