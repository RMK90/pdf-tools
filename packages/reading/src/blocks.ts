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
  /** Only with the layout, see "PageLayout". The fonts that runs name, by their number. */
  readonly fonts?: ReadonlyMap<number, FontFacts>;
  /** Only with the layout. The headers and footers that pages name. The same one stands here once. */
  readonly furniture?: ReadonlyMap<number, Furniture>;
}

/**
 * The layout is what a reader gives only when it is asked for it, and a writer uses only when it keeps it:
 * every "layout", "look", "font" and "field" below, and the blocks "rule". Without it a document is as it
 * always was. All lengths are in points on the page as it shows. "Start" is the side at which the text
 * around it begins: the right one in Arabic.
 */
export interface PageLayout {
  /**
   * Around the text and the tables of the page, but not its header, its footer and what stands in the margin.
   * As wide and as high as on the pages near it, where those reach further. A picture can stand out of it.
   */
  readonly content: Box;
  /** Their numbers in "furniture". They are then not in "leftOut". */
  readonly header?: number;
  readonly footer?: number;
  /** A first page, of the file or of a part of it, whose header or footer differs from those that follow. */
  readonly isFirstOfItsKind?: true;
  /** What the page calls itself, if a header or footer says it. */
  readonly number?: {
    readonly value: number;
    readonly style: 'decimal' | 'arabic-indic' | 'i' | 'I';
  };
}

/** A header or a footer, as it stands on the first page that has it. */
export interface Furniture {
  readonly why: 'header' | 'footer';
  readonly box: Box;
  /** Its text, its pictures and its lines. Runs with "field" are written anew on every page. */
  readonly blocks: readonly Exclude<Block, List>[];
}

export interface FontFacts {
  /** As the file names it, without the sign of a part of a font: "ArialMT", "TimesNewRomanPS-BoldMT". */
  readonly name: string;
  readonly isSerif: boolean;
  readonly isMono: boolean;
  /** How far each letter that the file draws with it moves on, as a share of the size. */
  readonly widths: ReadonlyMap<string, number>;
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
  readonly layout?: PageLayout;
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
  /** Only with the layout: where each column stands, in the order in which they are read. */
  readonly places?: readonly Box[];
}

export type Block = Heading | Paragraph | List | Table | PictureBlock | Rule;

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
  readonly isUnderlined?: true;
  /**
   * In points, only with the layout: how far smaller letters stand above their line, such as the number of a
   * note, or below it if less than 0. "size" is theirs as it is on the page.
   */
  readonly rise?: number;
  /** Its number in "fonts". */
  readonly font?: number;
  /** In a header or footer: the number of the page, or how many pages there are. The text is that of the page it was read on. */
  readonly field?: 'page' | 'pages';
}

interface Text {
  /** The base direction of the paragraph. Its runs can have others. */
  readonly direction: Direction;
  readonly align: 'start' | 'center' | 'end' | 'justify';
  readonly runs: readonly Run[];
  readonly layout?: TextLayout;
}

/**
 * Where a paragraph stands in its column or its cell. Each of its lines is "lineHeight" high, and its letters
 * stand at four fifths of that ("BASELINE"). So the box begins that much above the first of them, and the room
 * between two blocks adds up to the places on the page.
 */
export interface TextLayout {
  readonly box: Box;
  /** From the sides of the column, or of the cell within its padding. */
  readonly indentStart: number;
  readonly indentEnd: number;
  /** How much further in the first line begins. Less than 0 where it hangs out, as the label of an item does. */
  readonly firstLine: number;
  /** The room above it that nothing else accounts for. The one below is that of the next block, but at the end. */
  readonly before: number;
  readonly after: number;
  /** From one baseline to the next. With one line, what its font asks for. */
  readonly lineHeight: number;
  readonly lines: number;
  /**
   * How much of the text of its runs, in code units, comes before the end of each line but the last. A space
   * between two lines counts to the first. Undefined where nobody can say.
   */
  readonly lineEnds?: readonly number[];
  /** One for each tab in its runs, where the text after it stands, from the start of the column. */
  readonly tabs: readonly TabStop[];
  /** The shade behind it, and the lines around it, if it is no table. */
  readonly fill?: string;
  readonly borders?: Borders;
}

/** The share of the height of a line above the place where its letters stand. */
export const BASELINE = 0.8;

export interface TabStop {
  readonly at: number;
  readonly align: 'start' | 'center' | 'end';
  /** What fills the room before it: the dots of a table of contents, the line that a name is written on. */
  readonly leader?: '.' | '_' | '-';
}

export interface Border {
  readonly width: number;
  readonly colour: string;
  readonly style: 'solid' | 'dashed' | 'dotted' | 'double';
}
/** A side without a line is undefined. */
export type Borders = Readonly<Record<'top' | 'bottom' | 'start' | 'end', Border | undefined>>;

/**
 * A line that is drawn by itself, over or under text, and belongs to no table. It takes no room: the block
 * after it says how far it stands from the one before.
 */
export interface Rule {
  readonly kind: 'rule';
  readonly box: Box;
  /** From the end of the block above it. */
  readonly before?: number;
  readonly width: number;
  readonly colour: string;
  /** Of a line that is not whole. */
  readonly style?: 'dashed' | 'dotted';
}

export interface Heading extends Text {
  readonly kind: 'heading';
  readonly level: 1 | 2 | 3 | 4 | 5 | 6;
}

export interface Paragraph extends Text {
  readonly kind: 'paragraph';
  /**
   * It goes on from the last paragraph of the page before. With the layout also from the last one of the
   * column before.
   */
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
  /** Only with the layout: how the label looks, if otherwise than the text. Its text is the label. */
  readonly labelRun?: Run;
  /** Only with the layout: where the text after the label begins, from the start of the column. */
  readonly textAt?: number;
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
  readonly layout?: TableLayout;
}

export interface TableLayout {
  readonly box: Box;
  /** Of every row, from the line above it to the line below it. */
  readonly rowHeights: readonly number[];
  /** The room above it, as for a paragraph. */
  readonly before?: number;
  /** It goes on from the last table of the page before: "row" when a row does, whose cells go on too. */
  readonly continues?: 'table' | 'row';
}

export interface Cell {
  readonly columnSpan: number;
  readonly rowSpan: number;
  /** No table in a table. */
  readonly blocks: readonly (Heading | Paragraph | List | PictureBlock | Rule)[];
  readonly look?: CellLook;
}

export interface CellLook {
  /** Undefined where the page shows through. */
  readonly fill?: string;
  readonly borders: Borders;
  /** From the side of the cell to its text. */
  readonly padding: Readonly<Record<'top' | 'bottom' | 'start' | 'end', number>>;
  readonly vertical: 'top' | 'middle' | 'bottom';
  /** Its text runs up the page (270) or down (90). The boxes of its blocks are those on the page. */
  readonly turn?: 90 | 270;
}

export interface PictureBlock {
  readonly kind: 'picture';
  /** Its number in "pictures". */
  readonly picture: number;
  /** Where it stands on the page. */
  readonly box: Box;
  /** What the file says it shows, if it does. */
  readonly description?: string;
  /**
   * Only with the layout. "line": by itself, or in a line of text. "beside": text runs past its side.
   * "behind": text stands on it. "over": it stands on the shade of a text or of a cell, away from the letters.
   * Only the first takes room, and says how far it stands from the block above.
   */
  readonly stands?: 'line' | 'beside' | 'behind' | 'over';
  readonly before?: number;
  /** Only with the layout: of the pictures of its page, or of its header, how many are drawn before it. */
  readonly layer?: number;
  /** So far it has to be turned, clockwise. The box is that of the turned picture. */
  readonly turn?: 90 | 180 | 270;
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
    case 'rule':
      return '';
  }
}

const textOfRuns = ({ runs }: Text): string => runs.map(({ text }) => text).join('');

/** The headers and footers of a page as they read on that page, with its own number in them. */
export function textOfFurniture(
  { layout }: Pick<PageBlocks, 'layout'>,
  { furniture }: Pick<DocumentBlocks, 'furniture'>,
): readonly { readonly why: Furniture['why']; readonly text: string }[] {
  return [layout?.header, layout?.footer].flatMap((number) => {
    const own = number === undefined ? undefined : furniture?.get(number);
    if (own === undefined) return [];
    const blocks = own.blocks.map((block): Block => {
      if (block.kind !== 'paragraph' && block.kind !== 'heading') return block;
      const runs = block.runs.map((run) =>
        run.field === 'page' && layout?.number !== undefined
          ? { ...run, text: numberAs(layout.number, run.text) }
          : run,
      );
      return { ...block, runs };
    });
    return [{ why: own.why, text: blocks.map(textOfBlock).join('\n') }];
  });
}

/**
 * The number of a page as the page writes it. "like" is how another page writes its own: "01" says that a zero
 * stands before the "2" too.
 */
function numberAs({ value, style }: NonNullable<PageLayout['number']>, like: string): string {
  if (style === 'decimal' || style === 'arabic-indic') {
    const digits = String(value).padStart(/^[0٠۰]/.test(like) ? like.length : 0, '0');
    if (style === 'decimal') return digits;
    const zero = /[\u06F0-\u06F9]/.test(like) ? 0x06f0 : 0x0660;
    return Array.from(digits, (digit) => String.fromCodePoint(zero + Number(digit))).join('');
  }
  let [left, text] = [value, ''];
  for (const [sign, worth] of ROMAN)
    while (left >= worth) [left, text] = [left - worth, text + sign];
  return style === 'I' ? text.toUpperCase() : text;
}
const ROMAN = [
  ...([
    ['m', 1000],
    ['cm', 900],
    ['d', 500],
    ['cd', 400],
    ['c', 100],
    ['xc', 90],
  ] as const),
  ...([
    ['l', 50],
    ['xl', 40],
    ['x', 10],
    ['ix', 9],
    ['v', 5],
    ['iv', 4],
    ['i', 1],
  ] as const),
];

/** What breaks this contract, in words for a developer. None of it quotes the text. */
export function blocksProblems({ pages, pictures, fonts, furniture }: DocumentBlocks): string[] {
  const problems: string[] = [];
  const checkColour = (at: string, colour: string | undefined) => {
    if (colour !== undefined && !isColour(colour)) problems.push(`${at}: colour`);
  };
  const checkBorders = (at: string, borders: Borders | undefined) => {
    for (const side of ['top', 'bottom', 'start', 'end'] as const) {
      const border = borders?.[side];
      if (border !== undefined && !(border.width > 0)) problems.push(`${at}: border`);
      checkColour(at, border?.colour);
    }
  };
  const checkLayout = (at: string, runs: readonly Run[], layout: TextLayout) => {
    const { box, indentStart, indentEnd, firstLine, before, after, lineHeight, lines } = layout;
    const lengths = [indentStart, indentEnd, firstLine, before, after, lineHeight];
    if (!isBox(box) || !lengths.every(Number.isFinite) || lineHeight <= 0 || lines < 1)
      problems.push(`${at}: layout`);
    const wanted = runs.reduce((sum, { text }) => sum + text.split('\t').length - 1, 0);
    const isRising = layout.tabs.every(
      (stop, nth) => stop.at > (layout.tabs[nth - 1]?.at ?? -Infinity),
    );
    const length = runs.reduce((sum, { text }) => sum + text.length, 0);
    const { lineEnds } = layout;
    if (
      lineEnds !== undefined &&
      (lineEnds.length !== lines - 1 ||
        !lineEnds.every((end, nth) => end > (lineEnds[nth - 1] ?? 0) && end < length))
    )
      problems.push(`${at}: line ends`);
    if (layout.tabs.length !== wanted || !isRising) problems.push(`${at}: tabs`);
    checkColour(at, layout.fill);
    checkBorders(at, layout.borders);
  };
  const checkText = (at: string, { runs, layout }: Text, isFurniture: boolean) => {
    if (layout !== undefined) checkLayout(at, runs, layout);
    if (runs.length === 0) problems.push(`${at}: no text`);
    for (const [index, run] of runs.entries()) {
      const own = `${at}, run ${String(index)}`;
      if (run.text === '') problems.push(`${own}: empty`);
      if (!(run.size > 0)) problems.push(`${own}: size`);
      checkColour(own, run.colour);
      if (run.font !== undefined && fonts?.has(run.font) !== true)
        problems.push(`${own}: no such font`);
      if (run.field !== undefined && !isFurniture)
        problems.push(`${own}: a field outside of a header`);
      const wrong = directionProblem(run);
      if (wrong !== undefined) problems.push(`${own}: ${wrong}`);
    }
  };
  const checkBlock = (at: string, block: Block, isFurniture = false) => {
    if (block.kind === 'heading' || block.kind === 'paragraph') checkText(at, block, isFurniture);
    if (block.kind === 'list') {
      if (block.items.length === 0) problems.push(`${at}: no items`);
      for (const [index, item] of block.items.entries()) {
        const own = `${at}, item ${String(index)}`;
        checkText(own, item, isFurniture);
        if (item.label === '') problems.push(`${own}: label`);
        if (!Number.isInteger(item.depth) || item.depth < 0) problems.push(`${own}: depth`);
      }
    }
    if (block.kind === 'picture') {
      if (!pictures.has(block.picture)) problems.push(`${at}: no such picture`);
      if (!isBox(block.box)) problems.push(`${at}: box`);
    }
    if (block.kind === 'rule') {
      if (!isBox(block.box) || !(block.width > 0)) problems.push(`${at}: box`);
      checkColour(at, block.colour);
    }
    if (block.kind === 'table') checkTable(at, block, isFurniture);
  };
  const checkTable = (
    at: string,
    { columns, rows, headRows, layout }: Table,
    isFurniture: boolean,
  ) => {
    if (
      layout !== undefined &&
      (layout.rowHeights.length !== rows.length || !layout.rowHeights.every((high) => high > 0))
    )
      problems.push(`${at}: row heights`);
    const sum = columns.reduce((all, share) => all + share, 0);
    if (columns.length === 0 || Math.abs(sum - 1) > 0.001) problems.push(`${at}: columns`);
    if (rows.length === 0 || headRows > rows.length) problems.push(`${at}: rows`);
    /** How many rows more each column is covered from above. */
    const covered = columns.map(() => 0);
    for (const [index, cells] of rows.entries()) {
      const own = `${at}, row ${String(index)}`;
      const taken = covered.map((left) => left > 0);
      for (const [place, left] of covered.entries()) covered[place] = Math.max(0, left - 1);
      for (const { columnSpan, rowSpan, blocks, look } of cells) {
        checkColour(own, look?.fill);
        checkBorders(own, look?.borders);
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
          checkBlock(`${own}, block ${String(nth)}`, block, isFurniture);
      }
      if (taken.slice(0, columns.length).includes(false)) problems.push(`${own}: a gap`);
    }
  };
  for (const [index, { page, width, height, sections, layout }] of pages.entries()) {
    const at = `page ${String(index)}`;
    if (page !== index) problems.push(`${at}: number`);
    if (!(width > 0 && height > 0)) problems.push(`${at}: size`);
    if (layout !== undefined && !isBox(layout.content)) problems.push(`${at}: content`);
    for (const why of ['header', 'footer'] as const) {
      const number = layout?.[why];
      if (number !== undefined && furniture?.get(number)?.why !== why)
        problems.push(`${at}: no such ${why}`);
    }
    for (const [part, { columns, blocks }] of sections.entries()) {
      if (!Number.isInteger(columns) || columns < 1) problems.push(`${at}: columns`);
      for (const [nth, block] of blocks.entries())
        checkBlock(`${at}, section ${String(part)}, block ${String(nth)}`, block);
    }
  }
  for (const [number, { why, blocks }] of furniture ?? [])
    for (const [nth, block] of blocks.entries())
      checkBlock(`${why} ${String(number)}, block ${String(nth)}`, block, true);
  return problems;
}

const isColour = (colour: string) => /^[0-9a-f]{6}$/.test(colour);
