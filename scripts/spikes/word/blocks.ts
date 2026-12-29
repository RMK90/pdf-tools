/** What a page is made of, for a Word file: what the readers give, the writer takes and the yardstick counts. */
export interface Run {
  readonly text: string;
  readonly isBold?: boolean;
  readonly isItalic?: boolean;
  /** As in "1f4e79". Undefined for black. */
  readonly colour?: string | undefined;
  /** In points. */
  readonly size?: number;
}

export interface TextBlock {
  readonly kind: 'heading' | 'paragraph' | 'item';
  readonly isRtl: boolean;
  readonly runs: readonly Run[];
  /** Of a heading, from 1. */
  readonly level?: number;
  /** Of an item: what stands before it on the page, such as "•" or "2.". */
  readonly label?: string;
}

export interface TableBlock {
  readonly kind: 'table';
  readonly isRtl: boolean;
  /** Cells in the order in which a row is read: in an Arabic table the first one stands at the right. */
  readonly rows: readonly (readonly string[])[];
}

export type Block = TextBlock | TableBlock;

/** Blocks that stand side by side on the page as columns, or in one column. */
export interface Section {
  readonly columns: number;
  readonly startsPage?: boolean;
  readonly blocks: readonly Block[];
}

export const textOfBlock = (block: Block): string =>
  block.kind === 'table'
    ? block.rows.map((cells) => cells.join('\t')).join('\n')
    : block.runs.map(({ text }) => text).join('');
