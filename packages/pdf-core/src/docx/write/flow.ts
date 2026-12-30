import type { Block, Direction, DocumentBlocks, PageBlocks, Paragraph } from '@pdf-tools/reading';
import type { Segment } from './runs.ts';

/** A block with the pages that begin right before it, and the text of the next pages that goes on in it. */
export interface Placed {
  readonly block: Block;
  readonly marks: string;
  readonly startsPage: boolean;
  readonly goesOn: Segment[];
}

/** Blocks between two changes of the page or its columns. Pages of the PDF do not end a part. */
export interface Part {
  readonly columns: number;
  readonly direction: Direction;
  /** In points. */
  readonly width: number;
  readonly height: number;
  readonly startsPage: boolean;
  readonly blocks: Placed[];
}

export interface Flow {
  readonly parts: readonly Part[];
  /** Pages that begin after the last block, since they hold nothing. */
  readonly marksAtEnd: string;
}

/** Where a page of the PDF begins, for whoever wants to compare the two. */
export const pageMark = (page: number) =>
  `<w:bookmarkStart w:id="${String(page)}" w:name="Page_${String(page + 1)}"/><w:bookmarkEnd w:id="${String(page)}"/>`;

export function flowOf({ pages }: DocumentBlocks): Flow {
  const parts: Part[] = [];
  let marks = '';
  let before: PageBlocks | undefined;
  for (const page of pages) {
    marks += pageMark(page.page);
    let isTop = true;
    for (const section of page.sections) {
      const { columns, direction } = section;
      for (const block of section.blocks) {
        const { width, height } = page;
        const last = parts.at(-1);
        const isSamePage =
          last !== undefined &&
          Math.abs(last.width - width) < 1 &&
          Math.abs(last.height - height) < 1;
        // From which side one column runs makes no difference.
        const isSamePart =
          isSamePage &&
          last.columns === columns &&
          (columns === 1 || last.direction === direction) &&
          (block !== section.blocks[0] || columns === 1 || isTop);
        const paragraph = last?.blocks.at(-1);
        if (isTop && isSamePart && isGoingOn(block) && paragraph?.block.kind === 'paragraph') {
          const spaced = needsSpace(paragraph) ? [{ ...firstRun(block), text: ' ' }] : [];
          paragraph.goesOn.push({ marks, runs: [...spaced, ...block.runs] });
        } else {
          const startsPage = isTop && before !== undefined && beginsAnew(before, block);
          const part: Part = isSamePart
            ? last
            : {
                columns,
                direction,
                width,
                height,
                startsPage: last !== undefined && (!isSamePage || startsPage),
                blocks: [],
              };
          if (part !== last) parts.push(part);
          part.blocks.push({
            block,
            marks,
            startsPage: startsPage && part === last,
            goesOn: [],
          });
        }
        marks = '';
        isTop = false;
      }
    }
    if (!isTop) before = page;
  }
  return { parts, marksAtEnd: marks };
}

const isGoingOn = (block: Block): block is Paragraph =>
  block.kind === 'paragraph' && block.continues === true;

const firstRun = ({ runs }: Paragraph) =>
  runs[0] ?? {
    text: '',
    direction: 'ltr' as const,
    size: 11,
    isBold: false,
    isItalic: false,
    colour: '000000',
  };

/** Two halves of a word need none: the first ends with its hyphen. */
function needsSpace({ block, goesOn }: Placed): boolean {
  if (block.kind !== 'paragraph') return false;
  const runs = goesOn.at(-1)?.runs ?? block.runs;
  return !/[\s\-\u00AD\u2010]$/.test(runs.at(-1)?.text ?? ' ');
}

/**
 * Whether a page of the PDF begins one of the Word file too. Its lines break elsewhere, so a break at every
 * page would leave a few lines alone on every other one. It begins a new one where the page before was not
 * full, or where a chapter begins.
 */
function beginsAnew(before: PageBlocks, first: Block): boolean {
  if (isGoingOn(first)) return false;
  if (first.kind === 'heading' && first.level === 1) return true;
  return heightOf(before) < before.height * 0.6;
}

/** About how much of the page its blocks take, in points, with ordinary margins. */
function heightOf({ sections, width, height }: PageBlocks): number {
  const blockHeight = (block: Block, room: number): number => {
    const text = (runs: Paragraph['runs']) => {
      const size = Math.max(6, ...runs.map((run) => run.size));
      const letters = runs.reduce((sum, run) => sum + run.text.length * run.size * 0.48, 0);
      return Math.max(1, Math.ceil(letters / Math.max(room, 1))) * size * 1.25 + size * 0.5;
    };
    switch (block.kind) {
      case 'heading':
      case 'paragraph':
        return text(block.runs);
      case 'list':
        return block.items.reduce((sum, { runs }) => sum + text(runs), 0);
      case 'picture':
        return block.box[3] - block.box[1] + 6;
      case 'rule':
        return 0;
      case 'table':
        return block.rows.reduce(
          (sum, cells) =>
            sum +
            Math.max(
              12,
              ...cells.map((cell) =>
                cell.blocks.reduce(
                  (own, inner) => own + blockHeight(inner, room / block.columns.length),
                  0,
                ),
              ),
            ),
          0,
        );
    }
  };
  const room = width * 0.78;
  const all = sections.reduce(
    (sum, { columns, blocks }) =>
      sum + blocks.reduce((own, block) => own + blockHeight(block, room / columns), 0) / columns,
    0,
  );
  return all + height * 0.16;
}
