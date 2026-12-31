import type {
  Border,
  Borders,
  Box,
  Direction,
  Heading,
  ListItem,
  Paragraph,
  PictureBlock,
  Rule,
  Run,
  TextLayout,
} from '@pdf-tools/reading';
import { arranged, type Piece } from '../write/runs.ts';
import type { Lists } from '../write/lists.ts';
import {
  escaped,
  mark,
  paragraphProperties,
  twips,
  type ParagraphProperties,
} from '../write/xml.ts';
import { isUpright, type Drawings } from './drawings.ts';
import { lineWithTabs, linesOf } from './fit.ts';
import { byScript, isArabicRun, type Fonts } from './fonts.ts';
import { runLook, runXml, type Look, type Styles } from './look.ts';

/** What all parts of the file share. */
export interface Shared {
  readonly fonts: Fonts;
  readonly styles: Styles;
  readonly lists: Lists;
  readonly drawings: Drawings;
}

/** A column or a cell, from its left side to its right one: Word's, and the one that the reader measured from. */
export interface Frame {
  readonly left: number;
  readonly right: number;
  readonly from: number;
  readonly to: number;
  /** The margins of a cell, at its start and its end. Text may use them, but Word hides what stands further out. */
  readonly spare?: readonly [number, number];
}

interface ParagraphItem {
  readonly kind: 'paragraph';
  readonly properties: { -readonly [Name in keyof ParagraphProperties]: ParagraphProperties[Name] };
  /** In twips. */
  before: number;
  after: number;
  /** Its height is exact, or "auto" for a picture. */
  readonly line: string;
  content: string;
}
export interface XmlItem {
  readonly kind: 'xml';
  xml: string;
}
type Item = ParagraphItem | XmlItem;

/** Where text stands on a known ground, letters keep a light colour. */
export interface Ground {
  readonly boxes: readonly Box[];
  /** Thick lines. A few words of a text can stand on one. */
  readonly bars?: readonly Box[];
}

/** The smallest line that Word draws as given, for a paragraph that is only there to hold something. */
const TINY = 20;
/** So far from the top, a text still begins there. */
const SAME_TOP = 5;
const SAME_SIDE = 3;
const SAME_LINE = 1.5;
/** Of a text so much wider than its place on the page, the page does not say how many lines it has. */
const MOST_ON_LINE = 2;
/** Less than this at the top of a page nobody sees. */
const UNSEEN = 1.5;
/** In lines, between two shaded texts. */
const APART = 3;

/**
 * Paragraphs one below the other, each at the place where the page has it. "y" is where Word is on the page:
 * the room above a paragraph is what lies between, so that a block that comes out higher moves the next one
 * only as far as there is no room (docs/tools/docx.md, "Places").
 */
export class Flow {
  readonly #shared: Shared;
  readonly #items: Item[] = [];
  y: number;
  /** Bookmarks for the paragraph that comes next. */
  marks = '';
  /** Room that the last paragraph leaves free at its end, so that its lines end where they did. */
  #less = 0;
  /** The sides of the last paragraph. */
  #sides: (Place & Pick<Paragraph, 'align'> & Pick<TextLayout, 'lines' | 'lineHeight'>) | undefined;
  /** The next paragraph begins a page. */
  startsPage = false;

  constructor(shared: Shared, y: number) {
    this.#shared = shared;
    this.y = y;
  }

  xml(): string {
    return this.#items
      .map((item) => (item.kind === 'xml' ? item.xml : paragraphXml(item)))
      .join('');
  }

  get last(): Item | undefined {
    return this.#items.at(-1);
  }
  get count(): number {
    return this.#items.length;
  }

  /** What stands at its own place on the page hangs in the first paragraph from "at" on. */
  hang(xml: string, at: number): void {
    if (xml === '') return;
    const first = this.#items.slice(at).find((item) => item.kind === 'paragraph');
    if (first === undefined) this.tiny(xml);
    else {
      // After the mark of the page, so that what hangs belongs to it.
      const marks = /^(?:<w:bookmark(?:Start|End)[^>]*>)*/.exec(first.content)?.[0] ?? '';
      first.content = marks + xml + first.content.slice(marks.length);
    }
  }

  /** The end of a section stands in its last paragraph. */
  end(sectPr: string): void {
    const last = this.last?.kind === 'paragraph' ? this.last : this.tiny();
    last.properties.sectPr = sectPr;
  }

  add(item: XmlItem): void {
    this.#items.push(item);
  }

  /** Room before something that has none of its own: a table. */
  gap(top: number): void {
    const room = top - this.y;
    const { last } = this;
    if (this.startsPage || last?.kind !== 'paragraph') {
      if (this.startsPage || last !== undefined || room >= 1) this.#spacer(Math.max(1, room));
    } else if (room > 0) {
      last.after += twips(room);
      this.y += twips(room) / 20;
    }
  }

  /** An empty paragraph of this height. */
  #spacer(room: number): ParagraphItem {
    const own = this.#push({}, 0, exact(Math.max(TINY, twips(room))), '');
    this.y += Math.max(TINY, twips(room)) / 20;
    return own;
  }

  tiny(content = ''): ParagraphItem {
    const own = this.#spacer(1);
    own.content += content;
    return own;
  }

  #push(
    properties: ParagraphProperties,
    before: number,
    line: string,
    content: string,
  ): ParagraphItem {
    const pageBreakBefore = this.startsPage ? mark('pageBreakBefore') : '';
    const own: ParagraphItem = {
      kind: 'paragraph',
      properties: { ...properties, pageBreakBefore },
      ...{ before, after: 0, line, content: this.marks + content },
    };
    this.marks = '';
    this.startsPage = false;
    this.#items.push(own);
    return own;
  }

  /** Word leaves out the room above a paragraph that begins a page, so a paragraph before it holds it. */
  #before(top: number): number {
    const room = top - this.y;
    if (this.startsPage) {
      if (room <= UNSEEN) return 0;
      this.#spacer(room);
      return 0;
    }
    return Math.max(0, twips(room));
  }

  text(
    block: Heading | Paragraph | ListItem,
    frame: Frame,
    ground: Ground,
    kind: {
      readonly style?: Look;
      readonly properties?: ParagraphProperties;
      /** Of an item that Word does not count, with the tab after it. */
      readonly label?: Run;
    } = {},
  ): void {
    const layout = this.#layoutOf(block, frame);
    const { direction, align } = block;
    const style = kind.style ?? this.#shared.styles.body;
    const place = placeOf(block, layout, frame);
    const shd = layout.fill === undefined ? '' : shade(layout.fill);
    const room = layout.box[1] - this.y;
    // Word shades the room between two texts of one shade. So far apart, they are two shades.
    const isApart = room > layout.lineHeight * APART && !this.startsPage;
    const { last } = this;
    if (shd !== '' && isApart && last?.kind === 'paragraph' && last.properties.shd === shd)
      this.#spacer(room);
    const before = this.#before(layout.box[1] - (layout.borders?.top?.width ?? 0));
    const height = twips(layout.lineHeight);
    const side = twips(frame.right - frame.left - Math.max(0, place.end));
    const tabs = tabsXml(block, layout, place.offset, side);
    const { xml, less } = this.#runs(block, layout, frame, ground, { ...kind, style });
    this.#less = Math.max(0, less);
    this.#sides = { ...place, align, lines: layout.lines, lineHeight: layout.lineHeight };
    const [atStart, atEnd] = { center: [0.5, 0.5], end: [1, 0] }[align as string] ?? [0, 1];
    const [mostAtStart, mostAtEnd] = frame.spare ?? [Infinity, Infinity];
    const own = {
      ...place,
      start: Math.max(-mostAtStart, place.start + less * (atStart ?? 0)),
      end: Math.max(-mostAtEnd, place.end + less * (atEnd ?? 0)),
    };
    this.#push(
      {
        ...kind.properties,
        bidi: direction === 'rtl' ? mark('bidi') : '',
        jc: alignment(align),
        // The numbering has an indent of its own, which holds where the paragraph names none.
        ind: 'label' in block ? itemIndentXml(own) : indentXml(own),
        tabs,
        pBdr: bordersXml(layout.borders, direction),
        shd,
      },
      before,
      exact(height),
      xml,
    );
    this.y += (before + layout.lines * height) / 20;
    this.y += (layout.borders?.top?.width ?? 0) + (layout.borders?.bottom?.width ?? 0);
  }

  /** The text goes on in the last paragraph, after a break. */
  goOn(block: Paragraph, frame: Frame, ground: Ground, how: 'page' | 'column'): boolean {
    const { last } = this;
    if (last?.kind !== 'paragraph') return false;
    const layout = this.#layoutOf(block, frame);
    // After a break the text begins at the top. Further down it has to be a paragraph of its own.
    if (Math.abs(layout.box[1] - this.y) > SAME_TOP) return false;
    // And so it has where it stands further in or out: a paragraph has the same sides on both pages.
    const [one, other] = [this.#sides, placeOf(block, layout, frame)];
    if (one === undefined || one.align !== block.align) return false;
    if (Math.abs(one.lineHeight - layout.lineHeight) > SAME_LINE) return false;
    const areLong = one.lines > 1 && layout.lines > 1;
    if (block.align !== 'center' && block.align !== 'end') {
      if (Math.abs(one.start - other.start) > SAME_SIDE) return false;
      if (areLong && Math.abs(one.end - other.end) > 2 * SAME_SIDE) return false;
    }
    // A hyphen that shows only at the end of a line does not show before a break.
    last.content = last.content.replace(/<w:softHyphen\/><\/w:r>$/, '<w:t>-</w:t></w:r>');
    last.content +=
      `<w:r><w:br w:type="${how}"/></w:r>${this.marks}` +
      this.#runs(block, layout, frame, ground, { style: this.#shared.styles.body }, this.#less).xml;
    this.marks = '';
    this.startsPage = false;
    this.y += layout.lines * layout.lineHeight;
    return true;
  }

  #runs(
    block: Heading | Paragraph | ListItem,
    layout: TextLayout,
    frame: Frame,
    ground: Ground,
    { style, label }: { readonly style: Look; readonly label?: Run },
    /** What the paragraph that it goes on in has already taken from the room. */
    taken = 0,
  ): { readonly xml: string; readonly less: number } {
    const { fonts } = this.#shared;
    const place = placeOf(block, layout, frame);
    const isFramed = layout.fill !== undefined || layout.borders !== undefined;
    // Of one line the label is a part. Of several, only the text after it is broken into lines.
    const labels = label === undefined ? [] : byScript(label);
    const isLabelLine = layout.lines === 1;
    const text = block.runs.flatMap(byScript);
    const given = isLabelLine ? [...labels, ...text] : text;
    const width = frame.right - frame.left - place.start - place.end - taken;
    const room = {
      width,
      // After its number, an item begins at the tab.
      firstLine:
        'label' in block && block.textAt !== undefined
          ? Math.max(place.first, block.textAt + place.offset - place.start)
          : place.first,
      lines: layout.lines,
      isJustified: block.align === 'justify',
      ends: layout.lineEnds,
      tabs: layout.tabs.map((tab) => ({ ...tab, at: tab.at + place.offset - place.start })),
    };
    const lines = linesOf(given, room, fonts);
    const fit = lines.scale;
    const isAllEnded = layout.lines > 1 && lines.breaks.length === layout.lines - 1;
    const line = layout.lines === 1 ? lineWithTabs(given, room, fit, fonts) : undefined;
    const runs = line?.runs ?? [
      ...(isLabelLine ? [] : labels),
      ...brokenAt(given, lines.breaks, layout.lineEnds),
    ];
    const hasGround =
      layout.fill !== undefined ||
      ground.boxes.some((box) => isOn(layout.box, box)) ||
      // Of such a text only the words on the bar are light: on the page nobody would see others.
      (ground.bars ?? []).some((bar) => isAcross(layout.box, bar));
    const lookOf = (run: Run) => runLook(run, fonts, style, { hasGround, fit });
    const key = (run: Run) =>
      [JSON.stringify(lookOf(run)), run.isUnderlined, run.field, run.rise].join(' ');
    const xml = arranged(
      [{ marks: '', runs }],
      block.direction,
      (one, other) => isArabicRun(one) === isArabicRun(other) && key(one) === key(other),
    )
      .flatMap(({ pieces }) => pieces)
      .map((piece) => {
        const look = lookOf({ ...piece.run, text: piece.text });
        // In halves of a point, as the size.
        const rise = Math.round((piece.run.rise ?? 0) * 2);
        const properties = runXml(look, style, {
          position: rise === 0 ? '' : mark('position', rise),
          u: piece.run.isUnderlined === true ? mark('u', 'single') : '',
          rtl: piece.direction === 'rtl' ? mark('rtl') : '',
        });
        return pieceXml(piece, properties);
      })
      .join('')
      .replaceAll(BREAK, '</w:t><w:br/><w:t xml:space="preserve">')
      .replaceAll(LINE_SPACE, ' ');
    // Letters that stay too wide run on over the side, and make no second line. A shade keeps its width.
    // The number of a page gets longer than it is here, and most often there is room for that in its line.
    const end = line === undefined || line.end === 0 ? 0 : line.end + roomForDigits(runs, fonts);
    const beyond =
      frame.spare === undefined
        ? Math.max(0, end * 1.01 - width)
        : layout.lines === 1
          ? Math.max(...frame.spare) * 2
          : 0;
    // With all breaks written, the whole side is free.
    const free = isAllEnded ? Math.min(lines.narrower, -place.end) : lines.narrower;
    return { xml, less: beyond > 0 ? -beyond : isFramed ? 0 : free };
  }

  item(given: ListItem, direction: Direction, frame: Frame, ground: Ground): void {
    const item = withRoomForLabel(given, frame);
    const { lists, fonts, styles } = this.#shared;
    const pStyle = mark('pStyle', 'ListParagraph');
    const counted = lists.numberOf(item, direction);
    const [first] = item.runs;
    const run: Run = {
      ...(first ?? PLAIN),
      ...item.labelRun,
      ...{ direction: item.direction, text: item.label },
    };
    if (counted !== undefined) {
      // The number looks like the end of the paragraph, not like its text.
      const rPr = runXml(
        runLook(run, fonts, styles.body, { hasGround: false, fit: 100 }),
        styles.body,
        {
          rtl: item.direction === 'rtl' ? mark('rtl') : '',
        },
      );
      const numPr = `<w:numPr>${mark('ilvl', counted.level)}${mark('numId', counted.id)}</w:numPr>`;
      this.text(item, frame, ground, { properties: { pStyle, numPr, rPr } });
      return;
    }
    const label: Run = { ...run, text: `${item.label}\t` };
    this.text(item, frame, ground, { properties: { pStyle }, label });
  }

  picture(block: PictureBlock, frame: Frame, direction: Direction): void {
    const [left, top, right, bottom] = block.box;
    const drawing = this.#shared.drawings.inLine(block);
    if (drawing === '') return;
    const before = this.#before(top);
    const start = direction === 'rtl' ? frame.right - right : left - frame.left;
    const small = `<w:rPr>${mark('sz', 2)}${mark('szCs', 2)}</w:rPr>`;
    this.#push(
      {
        bidi: direction === 'rtl' ? mark('bidi') : '',
        ind: indentXml({
          start,
          end: Math.min(0, frame.right - frame.left - start - (right - left)),
          first: 0,
        }),
        rPr: small,
      },
      before,
      'w:line="240" w:lineRule="auto"',
      drawing.replace('<w:r>', `<w:r>${small}`),
    );
    this.y += before / 20 + bottom - top;
  }

  /**
   * A line across: a paragraph as high as nothing with a border, if there is room for one before "next".
   * Otherwise it is drawn at its place on the page, and this gives it for "hang".
   */
  rule(rule: Rule, frame: Frame, next: number | undefined): string {
    const { box, width, colour, style = 'solid' } = rule;
    const top = (box[1] + box[3]) / 2 - width / 2;
    const isFree = top >= this.y - 0.3 && (next ?? Infinity) >= top + width + TINY / 20;
    if (isUpright(box) || width > 6 || !isFree || this.startsPage)
      return this.#shared.drawings.line(rule);
    const before = this.#before(top);
    this.#push(
      {
        pBdr: `<w:pBdr>${borderXml('top', { width, colour, style })}</w:pBdr>`,
        // Word draws a border a little wider than the text.
        ind: `<w:ind w:left="${String(twips(box[0] - frame.left + OUT))}" w:right="${String(twips(frame.right - box[2] + OUT))}"/>`,
      },
      before,
      exact(TINY),
      '',
    );
    this.y += (before + TINY) / 20 + width;
    return '';
  }

  #layoutOf(block: Heading | Paragraph | ListItem, frame: Frame): TextLayout {
    if (block.layout === undefined) return this.#guessed(block, frame);
    const layout = withNumberAtEnd(block, block.layout, frame);
    if (layout.lines > 1) return layout;
    const { fonts } = this.#shared;
    const wide = block.runs.reduce((sum, run) => sum + fonts.widthOf(run), 0);
    const { box, lineHeight } = layout;
    if (wide <= MOST_ON_LINE * Math.max(box[2] - box[0], lineHeight)) return layout;
    const room = Math.max(lineHeight, frame.right - frame.left - layout.indentStart);
    return { ...layout, lines: Math.max(1, Math.ceil((wide * 1.05) / room)) };
  }

  /** Of a text that says nothing about its place, as on a page that was read from its picture. */
  #guessed({ runs }: Pick<Paragraph, 'runs'>, { left, right }: Frame): TextLayout {
    const size = Math.max(6, ...runs.map((run) => run.size));
    const wide = runs.reduce((sum, run) => sum + this.#shared.fonts.widthOf(run), 0);
    const lineHeight = size * 1.2;
    const lines = Math.max(1, Math.ceil(wide / Math.max(right - left, 1)));
    const top = this.y + (this.startsPage ? 0 : size * 0.4);
    return {
      box: [left, top, right, top + lines * lineHeight],
      ...{ indentStart: 0, indentEnd: 0, firstLine: 0, before: 0, after: 0 },
      ...{ lineHeight, lines, tabs: [] },
    };
  }
}

/** For a number of three digits more than the page has. */
export function roomForDigits(runs: readonly Run[], fonts: Fonts): number {
  const count = runs.find((run) => run.field !== undefined);
  return count === undefined ? 0 : fonts.widthOf(count, '000');
}

/**
 * The number of a page behind the last tab ends where it ends on the page, and gets longer towards the text
 * before it. LibreOffice cuts off what stands out of a footer.
 */
function withNumberAtEnd(
  { runs, direction }: Heading | Paragraph | ListItem,
  layout: TextLayout,
  { from, to }: Frame,
): TextLayout {
  const last = layout.tabs.at(-1);
  const isBehind =
    runs.findLastIndex((run) => run.field !== undefined) >=
    Math.max(
      0,
      runs.findLastIndex((run) => run.text.includes('\t')),
    );
  if (last?.align !== 'start' || layout.lines > 1 || !isBehind) return layout;
  if (!runs.some((run) => run.field !== undefined)) return layout;
  const at = direction === 'rtl' ? to - layout.box[0] : layout.box[2] - from;
  return at <= last.at
    ? layout
    : { ...layout, tabs: [...layout.tabs.slice(0, -1), { ...last, at, align: 'end' }] };
}

/** The label of an item stands so much before its text, in sizes of the letters. */
const LABEL = 1;
/** A first line that begins so much further in has room for the label. */
const LABEL_ROOM = 0.6;

/**
 * A file can call a text an item whose label is no letter of the page. Its text begins where the line does
 * then. Word would write the label there, and the text at the next tab, which can be anywhere.
 */
function withRoomForLabel(item: ListItem, { spare }: Frame): ListItem {
  const { layout, textAt, runs, align } = item;
  if (layout === undefined || textAt === undefined || align === 'center' || align === 'end')
    return item;
  const { indentStart, firstLine, lines } = layout;
  if (Math.abs(indentStart + firstLine - textAt) >= 1) return item;
  const size = runs[0]?.size ?? PLAIN.size;
  // The start of a single line is what the page shows, so there the label always goes before it.
  if (lines > 1 && firstLine > size * LABEL_ROOM)
    return { ...item, layout: { ...layout, firstLine: 0 } };
  const out = Math.min(size * LABEL, Math.max(0, (spare?.[0] ?? Infinity) + textAt));
  const [left, top, right, bottom] = layout.box;
  const box: Box =
    lines > 1
      ? layout.box
      : item.direction === 'rtl'
        ? [left, top, right + out, bottom]
        : [left - out, top, right, bottom];
  return { ...item, layout: { ...layout, box, firstLine: firstLine - out } };
}

/** Stand for the end of a line, and for a space at one, until the text is written. No page has them. */
const [BREAK, LINE_SPACE] = ['\u2028', '\u1680'];

function brokenAt(
  runs: readonly Run[],
  breaks: readonly number[],
  ends: readonly number[] = [],
): readonly Run[] {
  if (breaks.length === 0 && ends.length === 0) return runs;
  let from = 0;
  return runs.map((run) => {
    const own = Array.from({ length: run.text.length }, (_, at) => {
      const letter = run.text.charAt(at);
      if (breaks.includes(from + at + 1)) return BREAK;
      return letter === ' ' && ends.includes(from + at + 1) ? LINE_SPACE : letter;
    }).join('');
    from += run.text.length;
    return { ...run, text: own };
  });
}

const PLAIN: Omit<Run, 'direction' | 'text'> = {
  ...{ size: 11, isBold: false, isItalic: false, colour: '000000' },
};
const OUT = 1.4;

function paragraphXml({ properties, before, after, line, content }: ParagraphItem): string {
  const room = `${before > 0 ? ` w:before="${String(before)}"` : ''}${after > 0 ? ` w:after="${String(after)}"` : ''}`;
  return `<w:p>${paragraphProperties({ ...properties, spacing: `<w:spacing${room} ${line}/>` })}${content}</w:p>`;
}
const exact = (height: number) => `w:line="${String(height)}" w:lineRule="exact"`;

/** A first line that begins further in than this belongs to something else. */
const MOST_FIRST = 0.7;

interface Place {
  /** From Word's column to the text. */
  readonly start: number;
  readonly end: number;
  readonly first: number;
}

/** A line can stand out of its column. */
function placeOf(
  block: Pick<Paragraph, 'direction' | 'align'>,
  layout: TextLayout,
  frame: Frame,
): Place & { readonly offset: number } {
  const place = placeOnPage(block, layout, frame);
  if (frame.spare === undefined) return place;
  // The room that the text has on the page goes before what it is said to stand in.
  const width = frame.right - frame.left;
  const free = Math.max(0, width - (layout.box[2] - layout.box[0]));
  const end = Math.min(Math.max(0, place.end), free);
  // Of an item its number begins first, and its text further in.
  const out = Math.min(Math.max(0, -place.first), width / 2);
  const start = Math.max(0, Math.min(place.start - out, free - end)) + out;
  const first = out > 0 ? -out : Math.min(place.first, Math.max(0, width - start - end) / 2);
  return { ...place, start, end, first };
}

function placeOnPage(
  { direction, align }: Pick<Paragraph, 'direction' | 'align'>,
  { box, indentStart, indentEnd, firstLine, lines }: TextLayout,
  { left, right, from, to }: Frame,
): Place & { readonly offset: number } {
  const isRight = direction === 'rtl';
  const [offset, back] = isRight ? [right - to, from - left] : [from - left, right - to];
  const wide = right - left - offset - back;
  const first = lines > 1 && firstLine > wide * MOST_FIRST ? 0 : firstLine;
  const place = { start: offset + indentStart, end: back + indentEnd, first, offset };
  // Of one line the page shows only where it begins, or only where it ends. The other side is free.
  const [near, far] = isRight ? [right - box[2], box[0] - left] : [box[0] - left, right - box[2]];
  if (align === 'end') return lines === 1 ? { start: 0, end: far, first: 0, offset } : place;
  if (align !== 'center') {
    if (lines > 1) return place;
    const start = near - firstLine;
    return { start, end: Math.min(0, far), first: firstLine, offset: start - indentStart };
  }
  // The middle of the text, and not that of the column, is what the page shows.
  const middle = (box[0] + box[2]) / 2 - (left + right) / 2;
  const aside = Math.abs(middle) < 1 ? 0 : 2 * middle * (isRight ? -1 : 1);
  return { start: Math.max(0, aside), end: Math.max(0, -aside), first: 0, offset };
}

function indentXml({ start, end, first }: Place): string {
  const [left, right, line] = [twips(start), twips(end), twips(first)];
  const all = [
    left === 0 ? '' : ` w:left="${String(left)}"`,
    right === 0 ? '' : ` w:right="${String(right)}"`,
    line === 0 ? '' : line > 0 ? ` w:firstLine="${String(line)}"` : ` w:hanging="${String(-line)}"`,
  ].join('');
  return all === '' ? '' : `<w:ind${all}/>`;
}

/** The numbering has an indent of its own, which holds for each side that an item does not name. */
function itemIndentXml({ start, end, first }: Place): string {
  const line =
    first < 0 ? `w:hanging="${String(twips(-first))}"` : `w:firstLine="${String(twips(first))}"`;
  return `<w:ind w:left="${String(twips(start))}" w:right="${String(twips(end))}" ${line}/>`;
}

const LEADERS = { '.': 'dot', _: 'underscore', '-': 'hyphen' } as const;
const SIDES = { start: 'left', center: 'center', end: 'right' } as const;

/** In twips: a stop that lies so little past the side is meant to be there, and stands so far inside. */
const [AT_SIDE, INSIDE] = [20, 2];

/** Word counts them from the side of its column. The text of an item begins at one, after its label. */
function tabsXml(
  block: Heading | Paragraph | ListItem,
  { tabs, indentStart }: TextLayout,
  offset: number,
  /** Where the lines end, in twips. */
  side: number,
): string {
  const stops = tabs.map(({ at, align, leader }) => {
    const own = twips(at + offset);
    // Word rounds a column in its own way, and goes to the next line for a tab that lies past it.
    const least = align === 'start' ? side - INSIDE : side;
    return { at: own > least && own <= side + AT_SIDE ? side - INSIDE : own, align, leader };
  });
  if ('label' in block && block.textAt !== undefined && Math.abs(block.textAt - indentStart) > 0.5)
    stops.push({ at: twips(block.textAt + offset), align: 'start', leader: undefined });
  if (stops.length === 0) return '';
  const xml = stops
    .sort((one, other) => one.at - other.at)
    .map(
      ({ at, align, leader }) =>
        `<w:tab w:val="${SIDES[align]}"${leader === undefined ? '' : ` w:leader="${LEADERS[leader]}"`} w:pos="${String(at)}"/>`,
    );
  return `<w:tabs>${xml.join('')}</w:tabs>`;
}

/** "right" is the end of the line in both directions: Word turns it round in a paragraph from the right. */
const alignment = (align: Paragraph['align']): string =>
  align === 'start' ? '' : mark('jc', { center: 'center', end: 'right', justify: 'both' }[align]);

const STYLES = { solid: 'single', dashed: 'dashed', dotted: 'dotted', double: 'double' } as const;
/** In eighths of a point, from a quarter to six points: what Word can draw. */
export const borderXml = (side: string, border: Border | undefined): string =>
  border === undefined
    ? `<w:${side} w:val="nil"/>`
    : `<w:${side} w:val="${STYLES[border.style]}" w:sz="${String(Math.min(48, Math.max(2, Math.round(border.width * (border.style === 'double' ? 8 / 3 : 8)))))}" w:space="0" w:color="${border.colour}"/>`;

/** Those of a paragraph stay left and right in Arabic too (measured in Word). */
function bordersXml(borders: Borders | undefined, direction: Direction): string {
  if (borders === undefined) return '';
  const { top, bottom, start, end } = borders;
  const [left, right] = direction === 'rtl' ? [end, start] : [start, end];
  const xml = Object.entries({ top, left, bottom, right }).map(([side, border]) =>
    border === undefined ? '' : borderXml(side, border),
  );
  return xml.join('') === '' ? '' : `<w:pBdr>${xml.join('')}</w:pBdr>`;
}

export const shade = (colour: string) => `<w:shd w:val="clear" w:color="auto" w:fill="${colour}"/>`;

/** Whether most of a text lies on something. */
function isOn([left, top, right, bottom]: Box, [from, up, to, down]: Box): boolean {
  const wide = Math.min(right, to) - Math.max(left, from);
  const high = Math.min(bottom, down) - Math.max(top, up);
  return wide > (right - left) * 0.6 && high > (bottom - top) * 0.6;
}

/** Whether a bar runs behind a line of text, along any part of it. */
const isAcross = ([left, top, right, bottom]: Box, [from, up, to, down]: Box): boolean =>
  Math.min(right, to) > Math.max(left, from) &&
  Math.min(bottom, down) - Math.max(top, up) > (bottom - top) * 0.6;

/** What lies between two halves of a word is a hyphen that shows only at the end of a line. */
const partXml = (text: string) =>
  text
    .split('\u00AD')
    .map((part) => (part === '' ? '' : `<w:t xml:space="preserve">${escaped(part)}</w:t>`))
    .join('<w:softHyphen/>');

/** As in "../write/runs.ts": a space between digits would let an Arabic paragraph turn a number round. */
const asOneNumber = (text: string) =>
  text.replace(/(?<=\p{Nd}) (?=\p{Nd})/gu, '\u00A0').replace(/(?<=\p{Nd})\u201A(?=\p{Nd})/gu, ',');

function pieceXml({ run, text, direction }: Piece, properties: string): string {
  const tidy = text.replace(/\s*[\r\n]+\s*/g, ' ');
  const isNumber = direction === 'ltr' && !/\p{L}/u.test(tidy);
  const own = (isNumber ? asOneNumber(tidy) : tidy).split('\t').map(partXml).join('<w:tab/>');
  if (own === '') return '';
  const xml = `<w:r>${properties}${own}</w:r>`;
  if (run.field === undefined) return xml;
  return `<w:fldSimple w:instr=" ${run.field === 'page' ? 'PAGE' : 'NUMPAGES'} ">${xml}</w:fldSimple>`;
}
