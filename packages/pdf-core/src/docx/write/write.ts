import { strToU8 } from 'fflate';
import type {
  Cell,
  Direction,
  DocumentBlocks,
  Heading,
  ListItem,
  Paragraph,
  Run,
  Table,
} from '@pdf-tools/reading';
import { flowOf, type Part, type Placed } from './flow.ts';
import { Lists } from './lists.ts';
import { halfPoints, looksOf, type Look, type Looks } from './looks.ts';
import { blobOf } from '../../blob.ts';
import { Pictures, sideOf } from './pictures.ts';
import { segmentsXml, type Segment } from './runs.ts';
import { stylesXml } from './styles.ts';
import {
  HEAD,
  mark,
  paragraphProperties,
  runProperties,
  twips,
  WORD,
  type ParagraphProperties,
} from './xml.ts';
import { zipPieces, type ShelvedBytes } from './zip.ts';

const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const PART = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
/** Word opens no page that is wider or higher than 22 inches. */
const LARGEST = 1584;
/** Between two columns. */
const GAP = 24;

/** A Word file from the blocks of a document. What it does and does not keep: docs/tools/docx.md. */
export function writeDocx(document: DocumentBlocks): Uint8Array {
  // Without a shelf, every piece is bytes.
  const pieces = piecesOf(document).filter((piece) => piece instanceof Uint8Array);
  const bytes = new Uint8Array(pieces.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const piece of pieces) {
    bytes.set(piece, at);
    at += piece.length;
  }
  return bytes;
}

/** The same as a file, with pictures from the shelf, which are then in memory at no time. */
export const writeDocxFile = (document: DocumentBlocks, shelf: PictureShelf): Blob =>
  new Blob(
    // Each piece by itself, since WebKit takes large blobs over on the thread of the page.
    piecesOf(document, shelf).map((piece) => (piece instanceof Blob ? piece : blobOf(piece, ''))),
    { type: DOCX },
  );
export const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/** Pictures by their number in the document. */
export type PictureShelf = ReadonlyMap<number, ShelvedBytes>;

function piecesOf(document: DocumentBlocks, shelf: PictureShelf = new Map()) {
  const looks = looksOf(document);
  const writer = new BodyWriter(document, looks);
  const body = writer.body();
  const numbering = writer.lists.xml();
  const pictures = writer.pictures.parts();
  const parts = {
    '[Content_Types].xml': contentTypes(numbering !== undefined),
    '_rels/.rels': relations([['document', 'officeDocument', 'word/document.xml']]),
    'word/document.xml': `${HEAD}<w:document xmlns:w="${WORD}" xmlns:r="${OFFICE}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${body}</w:body></w:document>`,
    'word/_rels/document.xml.rels': relations([
      ['styles', 'styles', 'styles.xml'],
      ['settings', 'settings', 'settings.xml'],
      ...(numbering === undefined ? [] : [['numbering', 'numbering', 'numbering.xml'] as const]),
      ...pictures.map(({ link, file }) => [link, 'image', file] as const),
    ]),
    'word/styles.xml': stylesXml(looks),
    'word/settings.xml': SETTINGS,
    ...(numbering === undefined ? {} : { 'word/numbering.xml': numbering }),
  };
  return zipPieces([
    ...Object.entries(parts).map(([name, text]) => ({ name, text: strToU8(text) })),
    ...pictures.map(({ number, file, bytes }) => ({
      name: `word/${file}`,
      packed: shelf.get(number) ?? bytes,
    })),
  ]);
}

/** Without this, Word opens the file as one of 2007 and says "Compatibility Mode". */
const SETTINGS = `${HEAD}<w:settings xmlns:w="${WORD}">${mark('defaultTabStop', 720)}<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;

const relations = (all: readonly (readonly [string, string, string])[]) =>
  `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">${all
    .map(
      ([id, type, target]) =>
        `<Relationship Id="${id}" Type="${OFFICE}/${type}" Target="${target}"/>`,
    )
    .join('')}</Relationships>`;

function contentTypes(hasNumbering: boolean): string {
  const ending = (name: string, type: string) =>
    `<Default Extension="${name}" ContentType="${type}"/>`;
  const part = (name: string, type: string) =>
    `<Override PartName="/word/${name}.xml" ContentType="${PART}.${type}+xml"/>`;
  return `${HEAD}<Types xmlns="${PACKAGE}/content-types">${[
    ending('rels', 'application/vnd.openxmlformats-package.relationships+xml'),
    ending('xml', 'application/xml'),
    ending('png', 'image/png'),
    ending('jpeg', 'image/jpeg'),
    part('document', 'document.main'),
    part('styles', 'styles'),
    part('settings', 'settings'),
    hasNumbering ? part('numbering', 'numbering') : '',
  ].join('')}</Types>`;
}

/** What surrounds a block: how much room it has, and what the paragraph that is written next must carry. */
interface Room {
  readonly width: number;
  readonly height: number;
  readonly direction: Direction;
  /** Of the page. Undefined in a cell and beside another column, where a picture has no side. */
  readonly pageWidth?: number;
}

class BodyWriter {
  readonly lists = new Lists();
  readonly pictures: Pictures;
  readonly #document: DocumentBlocks;
  readonly #looks: Looks;
  /** Bookmarks that wait for the next paragraph, wherever it stands. */
  #marks = '';
  #startsPage = false;
  /** A table has no room below it by itself. A heading brings its own. */
  #isBelowTable = false;
  /** Goes into the last paragraph of a part. */
  #section = '';

  constructor(document: DocumentBlocks, looks: Looks) {
    this.#document = document;
    this.#looks = looks;
    this.pictures = new Pictures(document.pictures);
  }

  body(): string {
    const { parts, marksAtEnd } = flowOf(this.#document);
    if (parts.length === 0) {
      this.#marks = marksAtEnd;
      const [page] = this.#document.pages;
      const { width, height } = page ?? { width: 595, height: 842 };
      const empty = { columns: 1, direction: 'ltr' as const, startsPage: false, blocks: [] };
      return this.#paragraph({}, '') + sectionXml({ ...empty, width, height });
    }
    const all = parts.map((part, at) => this.#part(part, at === parts.length - 1));
    const last = parts.at(-1);
    return all.join('') + marksAtEnd + (last === undefined ? '' : sectionXml(last));
  }

  #part(part: Part, isLast: boolean): string {
    const room: Room = {
      width: columnWidth(part),
      height: innerSize(part).height,
      direction: part.direction,
      ...(part.columns === 1 ? { pageWidth: part.width } : {}),
    };
    const xml = part.blocks.map((placed, at) => {
      this.#marks += placed.marks;
      this.#startsPage ||= placed.startsPage;
      const isEnd = at === part.blocks.length - 1;
      const { kind } = placed.block;
      const end = isEnd && !isLast ? sectionXml(part) : '';
      const own = this.#block(placed, room, tabStops(part.blocks, at, room.width), end);
      const next = part.blocks[at + 1]?.block.kind;
      this.#isBelowTable = kind === 'table' && next !== 'heading' && next !== 'table';
      if (kind !== 'table') return own;
      // Word joins two tables that touch, and adds a paragraph to a file or a part that ends with one.
      const isTouching = isEnd || next === 'table';
      return (
        own + (isTouching ? `<w:p>${paragraphProperties({ ...SMALL, sectPr: end })}</w:p>` : '')
      );
    });
    return xml.join('');
  }

  /** The end of a part stands in its last paragraph. Of a table, whoever calls this writes it. */
  #block(
    { block, goesOn }: Pick<Placed, 'block' | 'goesOn'>,
    room: Room,
    tabs = '',
    end = '',
  ): string {
    if (block.kind !== 'table' && block.kind !== 'list') this.#section = end;
    switch (block.kind) {
      case 'heading':
        return this.#heading(block);
      case 'paragraph':
        return this.#text(block, { tabs }, this.#looks.body, goesOn);
      case 'list':
        return block.items
          .map((item, at) => {
            if (at === block.items.length - 1) this.#section = end;
            return this.#item(item, block.direction);
          })
          .join('');
      case 'table':
        return this.#table(block, room.width);
      case 'picture': {
        const { pageWidth, direction } = room;
        const side = pageWidth === undefined ? 'start' : sideOf(block, pageWidth, direction);
        const bidi = direction === 'rtl' ? mark('bidi') : '';
        return this.#paragraph({ bidi, jc: alignment(side) }, this.pictures.xml(block, room));
      }
      // Only a reader that was asked for the layout gives one.
      case 'rule':
        return '';
    }
  }

  #heading(heading: Heading): string {
    const style = this.#looks.headings.get(heading.level) ?? this.#looks.body;
    return this.#text(
      heading,
      { pStyle: mark('pStyle', `Heading${String(heading.level)}`) },
      style,
    );
  }

  #text(
    { direction, align, runs }: Heading | Paragraph | ListItem,
    properties: ParagraphProperties,
    style: Look,
    goesOn: readonly Segment[] = [],
  ): string {
    return this.#paragraph(
      { ...properties, bidi: direction === 'rtl' ? mark('bidi') : '', jc: alignment(align) },
      segmentsXml([{ marks: '', runs }, ...goesOn], direction, style),
    );
  }

  #item(item: ListItem, direction: Direction): string {
    const { body } = this.#looks;
    const pStyle = mark('pStyle', 'ListParagraph');
    const counted = this.lists.numberOf(item, direction);
    const [first] = item.runs;
    if (counted !== undefined) {
      // The number looks like the end of the paragraph, not like its text.
      const half = halfPoints(first?.size ?? body.size);
      const isOther = half !== halfPoints(body.size);
      const rPr = runProperties({
        sz: isOther ? mark('sz', half) : '',
        szCs: isOther ? mark('szCs', half) : '',
        rtl: item.direction === 'rtl' ? mark('rtl') : '',
      });
      const numPr = `<w:numPr>${mark('ilvl', counted.level)}${mark('numId', counted.id)}</w:numPr>`;
      return this.#text(item, { pStyle, numPr, rPr }, body);
    }
    const plain = { ...body, isBold: false, isItalic: false };
    const label: Run = { ...plain, ...first, direction: item.direction, text: `${item.label}\t` };
    const [left, hanging] = [360 * (item.depth + 1) + 600, 600];
    const ind = `<w:ind w:left="${String(left)}" w:hanging="${String(hanging)}"/>`;
    return this.#text({ ...item, runs: [label, ...item.runs] }, { pStyle, ind }, body);
  }

  #paragraph(properties: ParagraphProperties, content: string): string {
    const all = {
      spacing: this.#isBelowTable ? '<w:spacing w:before="120"/>' : '',
      ...properties,
      pageBreakBefore: this.#startsPage ? mark('pageBreakBefore') : '',
      sectPr: this.#section,
    };
    const xml = `<w:p>${paragraphProperties(all)}${this.#marks}${content}</w:p>`;
    [this.#marks, this.#startsPage, this.#section] = ['', false, ''];
    this.#isBelowTable = false;
    return xml;
  }

  #table({ direction, columns, rows, headRows }: Table, room: number): string {
    const edges = columns.reduce<number[]>(
      (all, share) => [...all, (all.at(-1) ?? 0) + share],
      [0],
    );
    const total = edges.at(-1) ?? 1;
    const places = edges.map((edge) => Math.round((edge / total) * twips(room)));
    const widthOf = (from: number, count: number) =>
      (places[from + count] ?? places.at(-1) ?? 0) - (places[from] ?? 0);
    /** Cells of rows above that reach down, by the column in which they begin. */
    const reaching = new Map<number, { left: number; columnSpan: number }>();

    const cellXml = (from: number, span: number, merge: string, content: string) => {
      const wide = span > 1 ? mark('gridSpan', span) : '';
      const width = `<w:tcW w:w="${String(widthOf(from, span))}" w:type="dxa"/>`;
      return `<w:tc><w:tcPr>${width}${wide}${merge}</w:tcPr>${content}</w:tc>`;
    };
    const empty = () => this.#paragraph({ bidi: direction === 'rtl' ? mark('bidi') : '' }, '');
    const rowXml = (cells: readonly Cell[], row: number) => {
      const xml: string[] = [];
      const waiting = [...cells];
      for (let at = 0; at < columns.length;) {
        const above = reaching.get(at);
        if (above !== undefined) {
          xml.push(cellXml(at, above.columnSpan, mark('vMerge'), empty()));
          if (above.left === 1) reaching.delete(at);
          else reaching.set(at, { ...above, left: above.left - 1 });
          at += above.columnSpan;
          continue;
        }
        const cell = waiting.shift();
        const span = Math.min(cell?.columnSpan ?? 1, columns.length - at);
        const height = Math.min(cell?.rowSpan ?? 1, rows.length - row);
        const own = { width: widthOf(at, span) / 20 - 11, height: 500, direction };
        const content = (cell?.blocks ?? []).map((block) =>
          this.#block({ block, goesOn: [] }, own),
        );
        const merge = height > 1 ? mark('vMerge', 'restart') : '';
        xml.push(cellXml(at, span, merge, content.join('') || empty()));
        if (height > 1) reaching.set(at, { left: height - 1, columnSpan: span });
        at += span;
      }
      const head =
        row < headRows ? `<w:trPr>${mark('cantSplit')}${mark('tblHeader')}</w:trPr>` : '';
      return `<w:tr>${head}${xml.join('')}</w:tr>`;
    };

    const grid = columns.map((_, at) => `<w:gridCol w:w="${String(widthOf(at, 1))}"/>`);
    const bidi = direction === 'rtl' ? mark('bidiVisual') : '';
    return `<w:tbl><w:tblPr>${mark('tblStyle', 'TableGrid')}${bidi}<w:tblW w:w="${String(places.at(-1) ?? 0)}" w:type="dxa"/></w:tblPr><w:tblGrid>${grid.join('')}</w:tblGrid>${rows.map(rowXml).join('')}</w:tbl>`;
  }
}

/** As good as no line, where Word insists on a paragraph. */
const SMALL: ParagraphProperties = {
  spacing: '<w:spacing w:before="0" w:after="0" w:line="120" w:lineRule="exact"/>',
};

/** "right" is the end of the line in both directions: Word turns it round in a paragraph from the right. */
function alignment(align: 'start' | 'center' | 'end' | 'justify'): string {
  if (align === 'start') return '';
  return mark('jc', { center: 'center', end: 'right', justify: 'both' }[align]);
}

/** Rows of a table that are written as text: the same stops for all that follow each other. */
function tabStops(blocks: readonly Placed[], at: number, width: number): string {
  const tabsIn = (place: number) => {
    const block = blocks[place]?.block;
    if (block?.kind !== 'paragraph') return 0;
    return block.runs.reduce((sum, { text }) => sum + text.split('\t').length - 1, 0);
  };
  if (tabsIn(at) === 0) return '';
  let most = tabsIn(at);
  for (const step of [-1, 1])
    for (let near = at + step; tabsIn(near) > 0; near += step) most = Math.max(most, tabsIn(near));
  const stops = Array.from({ length: most }, (_, stop) => {
    const place = Math.round((twips(width) * (stop + 1)) / (most + 1));
    return `<w:tab w:val="left" w:pos="${String(place)}"/>`;
  });
  return `<w:tabs>${stops.join('')}</w:tabs>`;
}

const scaleOf = ({ width, height }: Part) => Math.min(1, LARGEST / Math.max(width, height));
/** The page of the PDF does not say its margins. Less than Word's own, so that a page finds its room. */
const marginOf = (part: Part) =>
  Math.min(57, Math.min(part.width, part.height) * 0.1) * scaleOf(part);
const innerSize = (part: Part) => ({
  width: part.width * scaleOf(part) - 2 * marginOf(part),
  height: part.height * scaleOf(part) - 2 * marginOf(part),
});
const columnWidth = (part: Part) =>
  (innerSize(part).width - GAP * (part.columns - 1)) / part.columns;

/** Columns of a part that is marked "bidi" are read from the right. */
function sectionXml(part: Part): string {
  const [width, height] = [part.width, part.height].map((side) => twips(side * scaleOf(part)));
  const margin = String(twips(marginOf(part)));
  const turned = part.width > part.height ? ' w:orient="landscape"' : '';
  return (
    `<w:sectPr>${mark('type', part.startsPage ? 'nextPage' : 'continuous')}` +
    `<w:pgSz w:w="${String(width)}" w:h="${String(height)}"${turned}/>` +
    `<w:pgMar w:top="${margin}" w:right="${margin}" w:bottom="${margin}" w:left="${margin}" w:header="567" w:footer="567" w:gutter="0"/>` +
    `<w:cols w:num="${String(part.columns)}" w:space="${String(twips(GAP))}"/>` +
    `${part.direction === 'rtl' ? mark('bidi') : ''}</w:sectPr>`
  );
}
