import type { Box } from './letter.ts';
import { directionProblem, isBox, type Direction } from './direction.ts';

/**
 * A document as headings, paragraphs, lists, tables and pictures: what the reader of a PDF gives and the
 * writer of a Word file takes. The contract between them. It knows nothing of either format.
 */
export interface DocumentBlocks {
  /** One for each page of the file, in order, also for those that hold nothing. */
  readonly pages: readonly PageBlocks[];
  /** The pictures that blocks name, by their number. The same picture stands here once. */
  readonly pictures: ReadonlyMap<number, Picture>;
}

export interface PageBlocks {
  /** Counted from 0. */
  readonly page: number;
  /** In points, as the page shows. */
  readonly width: number;
  readonly height: number;
  /** Where the blocks come from: the tags of the file, or the places of its letters. */
  readonly source: 'tags' | 'places';
  /** From top to bottom. Text that runs over the whole width, then two columns, are two sections. */
  readonly sections: readonly Section[];
  /** Text of the page that no block has, so that whoever counts letters knows of it. */
  readonly leftOut: readonly LeftOut[];
  /** What a person should be told about this page. */
  readonly notes: readonly PageNote[];
}

export interface LeftOut {
  /** As it is typed. */
  readonly text: string;
  readonly why: 'header' | 'footer' | 'margin';
}

/**
 * - "table-as-text": something looks like a table, but nobody can say where its cells are. Its rows are
 *   paragraphs with tabs.
 * - "form": fields to fill in. Their places say nothing about the order.
 * - "picture-only": nothing but a picture, as a scan. It needs text recognition.
 * - "unreadable": letters whose font does not say what they are.
 */
export type PageNote = 'table-as-text' | 'form' | 'picture-only' | 'unreadable';

/** Blocks that stand side by side as columns, or in one column. */
export interface Section {
  readonly columns: number;
  /** Which column is read first: in Arabic the one at the right. */
  readonly direction: Direction;
  /** In the order in which they are read, one column after the other. */
  readonly blocks: readonly Block[];
}

export type Block = Heading | Paragraph | List | Table | PictureBlock;

export interface Run {
  /**
   * As it is typed. Runs of a paragraph follow each other without anything between them, so a space between
   * two words belongs to one of them. A line of the page that only ended at the edge ends with a space.
   */
  readonly text: string;
  readonly direction: Direction;
  /** In points. */
  readonly size: number;
  readonly isBold: boolean;
  readonly isItalic: boolean;
  /** Six digits as in "1f4e79". */
  readonly colour: string;
}

interface Text {
  /** The base direction of the paragraph. Its runs can have others. */
  readonly direction: Direction;
  readonly align: 'start' | 'center' | 'end' | 'justify';
  readonly runs: readonly Run[];
}

export interface Heading extends Text {
  readonly kind: 'heading';
  readonly level: 1 | 2 | 3 | 4 | 5 | 6;
}

export interface Paragraph extends Text {
  readonly kind: 'paragraph';
  /** It goes on from the last paragraph of the page before. */
  readonly continues?: true;
}

export interface List {
  readonly kind: 'list';
  readonly direction: Direction;
  readonly items: readonly ListItem[];
}

export interface ListItem extends Text {
  /** 0 for the outermost. */
  readonly depth: number;
  /** What stands before it on the page, as it is typed: "•", "2.", "(ب)", "٣-". It is not in the runs. */
  readonly label: string;
  /** Of a numbered item the kind of its number and its value. Undefined for a sign such as "•". */
  readonly number?: ItemNumber;
}

export interface ItemNumber {
  /** "1", "١", "a", "A", "i", "I", or the Arabic letters in the order أ ب ج or ا ب ت. */
  readonly style: 'decimal' | 'arabic-indic' | 'a' | 'A' | 'i' | 'I' | 'abjad' | 'alifbata';
  readonly value: number;
}

export interface Table {
  readonly kind: 'table';
  /** In an Arabic table the first cell of a row stands at the right. */
  readonly direction: Direction;
  /** Share of the width of each column, in the order in which a row is read. They add up to 1. */
  readonly columns: readonly number[];
  /** Cells that another one covers are left out. */
  readonly rows: readonly (readonly Cell[])[];
  /** So many rows at the top are the head. */
  readonly headRows: number;
}

export interface Cell {
  readonly columnSpan: number;
  readonly rowSpan: number;
  /** No table in a table. */
  readonly blocks: readonly (Heading | Paragraph | List | PictureBlock)[];
}

export interface PictureBlock {
  readonly kind: 'picture';
  /** Its number in "pictures". */
  readonly picture: number;
  /** Where it stands on the page. */
  readonly box: Box;
  /** What the file says it shows, if it does. */
  readonly description?: string;
}

export interface Picture {
  readonly type: 'image/png' | 'image/jpeg';
  readonly bytes: Uint8Array;
  /** In pixels. */
  readonly width: number;
  readonly height: number;
}

/** The text of a block as it is read, the labels of items with it: lines end with a line break, cells with a tab. */
export function textOfBlock(block: Block): string {
  switch (block.kind) {
    case 'heading':
    case 'paragraph':
      return textOfRuns(block);
    case 'list':
      return block.items.map((item) => `${item.label} ${textOfRuns(item)}`).join('\n');
    case 'table':
      return block.rows
        .map((cells) => cells.map(({ blocks }) => blocks.map(textOfBlock).join('\n')).join('\t'))
        .join('\n');
    case 'picture':
      return '';
  }
}

const textOfRuns = ({ runs }: Text): string => runs.map(({ text }) => text).join('');

/** What breaks this contract, in words for a developer. None of it quotes the text. */
export function blocksProblems({ pages, pictures }: DocumentBlocks): string[] {
  const problems: string[] = [];
  const checkText = (at: string, { runs }: Text) => {
    if (runs.length === 0) problems.push(`${at}: no text`);
    for (const [index, run] of runs.entries()) {
      const own = `${at}, run ${String(index)}`;
      if (run.text === '') problems.push(`${own}: empty`);
      if (!(run.size > 0)) problems.push(`${own}: size`);
      if (!/^[0-9a-f]{6}$/.test(run.colour)) problems.push(`${own}: colour`);
      const wrong = directionProblem(run);
      if (wrong !== undefined) problems.push(`${own}: ${wrong}`);
    }
  };
  const checkBlock = (at: string, block: Block) => {
    if (block.kind === 'heading' || block.kind === 'paragraph') checkText(at, block);
    if (block.kind === 'list') {
      if (block.items.length === 0) problems.push(`${at}: no items`);
      for (const [index, item] of block.items.entries()) {
        const own = `${at}, item ${String(index)}`;
        checkText(own, item);
        if (item.label === '') problems.push(`${own}: label`);
        if (!Number.isInteger(item.depth) || item.depth < 0) problems.push(`${own}: depth`);
      }
    }
    if (block.kind === 'picture') {
      if (!pictures.has(block.picture)) problems.push(`${at}: no such picture`);
      if (!isBox(block.box)) problems.push(`${at}: box`);
    }
    if (block.kind === 'table') checkTable(at, block);
  };
  const checkTable = (at: string, { columns, rows, headRows }: Table) => {
    const sum = columns.reduce((all, share) => all + share, 0);
    if (columns.length === 0 || Math.abs(sum - 1) > 0.001) problems.push(`${at}: columns`);
    if (rows.length === 0 || headRows > rows.length) problems.push(`${at}: rows`);
    /** How many rows more each column is covered from above. */
    const covered = columns.map(() => 0);
    for (const [index, cells] of rows.entries()) {
      const own = `${at}, row ${String(index)}`;
      const taken = covered.map((left) => left > 0);
      for (const [place, left] of covered.entries()) covered[place] = Math.max(0, left - 1);
      for (const { columnSpan, rowSpan, blocks } of cells) {
        const first = taken.indexOf(false);
        const places = Array.from({ length: columnSpan }, (_, more) => first + more);
        if (
          first < 0 ||
          columnSpan < 1 ||
          rowSpan < 1 ||
          places.some((one) => taken[one] !== false)
        )
          problems.push(`${own}: cells`);
        for (const one of places) {
          taken[one] = true;
          covered[one] = rowSpan - 1;
        }
        for (const [nth, block] of blocks.entries())
          checkBlock(`${own}, block ${String(nth)}`, block);
      }
      if (taken.slice(0, columns.length).includes(false)) problems.push(`${own}: a gap`);
    }
  };
  for (const [index, { page, width, height, sections }] of pages.entries()) {
    const at = `page ${String(index)}`;
    if (page !== index) problems.push(`${at}: number`);
    if (!(width > 0 && height > 0)) problems.push(`${at}: size`);
    for (const [part, { columns, blocks }] of sections.entries()) {
      if (!Number.isInteger(columns) || columns < 1) problems.push(`${at}: columns`);
      for (const [nth, block] of blocks.entries())
        checkBlock(`${at}, section ${String(part)}, block ${String(nth)}`, block);
    }
  }
  return problems;
}
