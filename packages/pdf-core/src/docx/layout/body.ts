import type { Block, Box, DocumentBlocks, Paragraph } from '@pdf-tools/reading';
import { alone, arrange } from './arrange.ts';
import { withoutCharts } from './chart.ts';
import { pageMark } from '../write/flow.ts';
import { mark, twips } from '../write/xml.ts';
import type { UsedPicture } from './drawings.ts';
import { Flow, type Frame, type Ground, type Shared } from './flow.ts';
import {
  boxOf,
  planOf,
  type Around,
  type NumberStyle,
  type Stretch,
  type WordSection,
} from './plan.ts';
import {
  addRows,
  apartFrom,
  blocksInto,
  inOrder,
  isSameTable,
  tableInto,
  tableOf,
  topAfter,
  type TableItem,
} from './table.ts';

/** A header or a footer, as a part of the file. */
export interface PartOfFile {
  readonly link: string;
  readonly kind: 'header' | 'footer';
  readonly file: string;
  /** What it holds, without the element around it. */
  readonly xml: string;
  readonly pictures: readonly UsedPicture[];
}

export interface Body {
  readonly xml: string;
  readonly parts: readonly PartOfFile[];
  readonly hasEven: boolean;
}

/** Of a page whose end nothing marks: so much is left free at its edge. Every line of Word is a little off. */
const EDGE = 2;
/** Closer to the text than this, a header that comes out a little higher would move it. */
const LINE = 14;
/**
 * Below the last line of a page, for a line that Word breaks where the page did not: also into the footer. Not
 * more, since LibreOffice gives a footer only the room below the text, and cuts off the rest of it.
 */
const SPARE = 26;

/**
 * All pages, each beginning where it began (docs/tools/docx.md, "Pages"). A page begins with a paragraph
 * that asks for it, and only where the size, the margins, the columns or the headers change with a section.
 */
export function bodyOf(document: DocumentBlocks, shared: Shared): Body {
  const { sections, hasEven } = planOf(document);
  const around = new Surroundings(document, shared);
  const flow = new Flow(shared, sections[0]?.top ?? 0);
  let sectPr = '';
  let table: TableItem | undefined;
  /** The first paragraph of the page that is written now, for what hangs at its own place. */
  let pageBegins = 0;
  let sectionBegins = 0;
  let hanging = '';
  let lastPage = -1;
  const all = sections.flatMap((section) =>
    section.stretches.map((stretch) => ({ section, stretch })),
  );

  for (const [at, { section, stretch }] of all.entries()) {
    const { page, blocks, places } = stretch;
    const isNewSection = section.stretches[0] === stretch;
    const isNewPage = page.page !== lastPage;
    if (isNewPage) {
      flow.hang(hanging, pageBegins);
      hanging = '';
    }
    if (isNewSection) {
      // A section ends in a paragraph of its own, also where all it has hangs at some place.
      if (at > 0 && flow.count === sectionBegins) flow.tiny();
      if (at > 0) flow.end(sectPr);
      sectionBegins = flow.count;
    }
    if (isNewPage) {
      flow.marks += pageMark(page.page);
      pageBegins = flow.count;
      lastPage = page.page;
      flow.startsPage = !isNewSection;
      flow.y = section.top;
    }
    if (isNewSection) sectPr = sectionXml(section, around, hasEven);
    const inPage = groundOf(page.sections.flatMap((one) => one.blocks));
    const { header, footer } = page.layout ?? {};
    const atEdges = [header, footer].flatMap((number) =>
      number === undefined ? [] : groundOf(document.furniture?.get(number)?.blocks ?? []),
    );
    const footerTop = footer === undefined ? undefined : document.furniture?.get(footer)?.box[1];
    const bars = page.sections.flatMap((one) => barsOf(one.blocks));
    const ground: Ground = { boxes: [...inPage, ...atEdges], bars };
    const next = all[at + 1];
    // What stands lower than the next part of the page begins would push that down.
    const below = next?.stretch.page.page === page.page ? next.stretch.top : undefined;
    const goesOnNext =
      next !== undefined && next.stretch.page.page !== page.page ? next.stretch : undefined;

    for (const { block, column } of stretch.apart ?? []) {
      const frame = { left: column[0], right: column[2], from: column[0], to: column[2] };
      hanging += apartFrom([block], frame, ground, shared, section.direction);
    }

    const top = flow.y;
    let lowest = top;
    for (const [column, own] of blocksByColumn(blocks, places).entries()) {
      const word = section.columns[column] ?? places[column] ?? section.columns[0];
      const seen = places[column] ?? word;
      if (word === undefined || seen === undefined) continue;
      const frame: Frame = { left: word[0], right: word[2], from: seen[0], to: seen[2] };
      const drawings = inPage.filter((box) => !isPaper(box, page));
      const sides = [seen[0], seen[2]] as const;
      const { inFlow, apart } = arrange(
        withoutCharts(alone(own, sides, page.height), drawings, sides),
        [page.width, page.height],
        drawings,
        [column > 0 ? top : flow.y, limitOf(section, footerTop)],
      );
      hanging += apartFrom(apart, frame, ground, shared, section.direction);
      const waiting = [...inFlow];
      const [first] = waiting;
      const isTop = column > 0 || isNewPage;
      if (column > 0) {
        lowest = Math.max(lowest, flow.y);
        flow.y = top;
      }
      if (isTop && first !== undefined && isGoingOn(first) && (column > 0 || flow.startsPage)) {
        if (flow.goOn(first, frame, ground, column > 0 ? 'column' : 'page')) waiting.shift();
        else if (column > 0) flow.tiny(COLUMN);
      } else if (column > 0) flow.tiny(COLUMN);
      else if (
        flow.startsPage &&
        first?.kind === 'table' &&
        first.layout?.continues !== undefined &&
        table !== undefined &&
        flow.last === table &&
        isSameTable(table, first) &&
        Math.abs(first.layout.box[1] - flow.y) < 3
      ) {
        const { marks, y } = flow;
        const goesOn = isTableGoingOn(goesOnNext) && waiting.length === 1;
        const more = tableOf(first, { shared, frame, y, startsPage: true, goesOn, marks });
        addRows(table, more.item);
        hanging += more.hanging;
        [flow.marks, flow.startsPage, flow.y] = ['', false, more.bottom];
        waiting.shift();
      }
      for (let each = waiting.shift(); each !== undefined; each = waiting.shift()) {
        if (each.kind === 'table') {
          const goesOn = waiting.length === 0 && isTableGoingOn(goesOnNext);
          hanging += tableInto(flow, each, frame, shared, goesOn);
          table = flow.last?.kind === 'xml' ? (flow.last as TableItem) : undefined;
          continue;
        }
        hanging += inOrder(
          flow,
          [each],
          frame,
          ground,
          shared,
          section.direction,
          topAfter(waiting) ?? below,
        );
      }
    }
    flow.y = Math.max(lowest, flow.y);
    // A page that holds nothing is one all the same.
    if (flow.marks !== '' && next?.stretch.page.page !== page.page) flow.tiny();
  }
  flow.hang(hanging, pageBegins);
  if (flow.last?.kind !== 'paragraph') flow.tiny();
  return { xml: flow.xml() + sectPr, parts: around.parts, hasEven };
}

/** With more of the page it is no chart, and the text on it is a text as any other. */
const PAPER = 0.75;
const isPaper = (
  [left, top, right, bottom]: Box,
  { width, height }: { readonly width: number; readonly height: number },
) => (right - left) * (bottom - top) > width * height * PAPER;

const COLUMN = '<w:r><w:br w:type="column"/></w:r>';

const isGoingOn = (block: Block): block is Paragraph =>
  block.kind === 'paragraph' && block.continues === true;
const isTableGoingOn = (next: Stretch | undefined) => {
  const [first] = next?.blocks ?? [];
  return first?.kind === 'table' && first.layout?.continues !== undefined;
};
/** What light letters can stand on: a picture, or a shade. */
const groundOf = (blocks: readonly Block[]): Box[] =>
  blocks.flatMap((block) =>
    block.kind === 'picture' && block.stands === 'behind' ? [block.box] : [],
  );

/** Lines so thick that letters can stand on them. */
const barsOf = (blocks: readonly Block[]): Box[] =>
  blocks.flatMap((block): Box[] => {
    if (block.kind !== 'rule' || block.width <= THICK) return [];
    const [left, top, right, bottom] = block.box;
    return [[left, top - block.width / 2, right, bottom + block.width / 2]];
  });
const THICK = 6;

/** Blocks come one column after the other. Each column is as long as its blocks lie in it. */
function blocksByColumn(blocks: readonly Block[], places: readonly Box[]): Block[][] {
  const all: Block[][] = places.map(() => []);
  if (places.length <= 1) return [[...blocks]];
  let column = 0;
  // A list can go on in the next column.
  const items = blocks.flatMap((block): Block[] =>
    block.kind === 'list' ? block.items.map((item) => ({ ...block, items: [item] })) : [block],
  );
  for (const block of items) {
    const box = block.kind === 'picture' || block.kind === 'rule' ? block.box : boxOf(block);
    const middle = box === undefined ? undefined : (box[0] + box[2]) / 2;
    const own =
      middle === undefined
        ? column
        : places.findIndex(([left, , right]) => middle >= left - 6 && middle <= right + 6);
    if (own >= 0) column = own;
    all[column]?.push(block);
  }
  return all;
}

/** Headers and footers. One that stands between the same margins is one part of the file. */
class Surroundings {
  readonly parts: PartOfFile[] = [];
  readonly #known = new Map<string, { link: string; top: number; bottom: number } | undefined>();
  readonly #document: DocumentBlocks;
  readonly #shared: Shared;
  readonly isNeeded: boolean;

  constructor(document: DocumentBlocks, shared: Shared) {
    this.#document = document;
    this.#shared = shared;
    this.isNeeded = document.pages.some(
      ({ layout }) => layout?.header !== undefined || layout?.footer !== undefined,
    );
  }

  topOf(number: number | undefined): number | undefined {
    const own = number === undefined ? undefined : this.#document.furniture?.get(number);
    return (own?.blocks ?? []).flatMap((block) =>
      block.kind === 'rule' ? [Math.min(block.box[1], block.box[3])] : (boxOf(block)?.[1] ?? []),
    )[0];
  }

  /**
   * With where it begins and ends on the page. All headers of a section begin at one height in Word, "from".
   * Without a number an empty one, since Word would repeat the last.
   */
  of(
    kind: 'header' | 'footer',
    number: number | undefined,
    { columns, width }: WordSection,
    from?: number,
  ) {
    const [first] = columns;
    const [left, right] = [
      Math.min(...columns.map((box) => box[0])),
      Math.max(...columns.map((box) => box[2])),
    ];
    const own = number === undefined ? undefined : this.#document.furniture?.get(number);
    const key =
      own === undefined || first === undefined
        ? `${kind} none`
        : [kind, number, ...[left, right, width, from ?? 0].map(Math.round)].join(' ');
    const known = this.#known.get(key);
    if (known !== undefined) return known;
    const top = this.topOf(number) ?? 0;
    const flow = new Flow(this.#shared, own === undefined ? 0 : (from ?? top));
    const { drawings } = this.#shared;
    const { links } = drawings.during(() => {
      if (own === undefined) return;
      const frame: Frame = { left, right, from: own.box[0], to: own.box[2] };
      const direction = own.blocks.flatMap((block) =>
        'direction' in block ? [block.direction] : [],
      )[0];
      flow.hang(
        blocksInto(
          flow,
          own.blocks,
          frame,
          { boxes: groundOf(own.blocks) },
          this.#shared,
          direction ?? 'ltr',
        ),
        0,
      );
    });
    if (flow.last?.kind !== 'paragraph') flow.tiny();
    const count = this.parts.length + 1;
    const made = { link: `part${String(count)}`, top, bottom: own === undefined ? 0 : flow.y };
    this.parts.push({
      ...{ link: made.link, kind, file: `${kind}${String(count)}.xml`, xml: flow.xml() },
      pictures: links,
    });
    this.#known.set(key, made);
    return made;
  }
}

const FORMATS: Readonly<Record<NumberStyle, string>> = {
  ...{ decimal: 'decimal', 'arabic-indic': 'decimal', i: 'lowerRoman', I: 'upperRoman' },
};

/** Where the text of a page has to end. */
function limitOf({ height, bottom }: WordSection, footerTop = height): number {
  const free = Math.max(bottom + SPARE, footerTop < height ? footerTop - 2 : height);
  return Math.max(bottom + 1, Math.min(height - EDGE, free));
}
function sectionXml(section: WordSection, surroundings: Surroundings, hasEven: boolean): string {
  const { width, height, columns, direction, startsPage, top, around } = section;
  const [left, right] = [
    Math.min(...columns.map((box) => box[0])),
    Math.max(...columns.map((box) => box[2])),
  ];
  const { first } = around;
  const usual = around.odd ?? around.even ?? first;
  const slots: readonly (readonly [string, Around | undefined])[] = [
    ['default', usual],
    ...(hasEven ? [['even', around.even ?? usual] as const] : []),
    ...(first === undefined ? [] : [['first', first] as const]),
  ];
  const tops = slots.flatMap(([, pair]) => surroundings.topOf(pair?.header) ?? []);
  const headerTop = Math.min(...tops);
  const own = slots.flatMap(([type, pair]) =>
    pair === undefined || !surroundings.isNeeded
      ? []
      : (['header', 'footer'] as const).map((kind) => ({
          kind,
          type,
          part: surroundings.of(
            kind,
            pair[kind],
            section,
            kind === 'header' && tops.length > 0 ? headerTop : undefined,
          ),
          isEmpty: pair[kind] === undefined,
        })),
  );
  const seen = (which: 'header' | 'footer') =>
    own.filter(({ kind, isEmpty }) => kind === which && !isEmpty).map(({ part }) => part);
  const headerBottom = Math.max(0, ...seen('header').map((part) => part.bottom));
  const footerTop = Math.min(height, ...seen('footer').map((part) => part.top));
  const footerBottom = Math.max(...seen('footer').map((part) => part.bottom));

  // Every page is told where to begin, so all free room is there for a page that comes out longer.
  const limit = limitOf(section, footerTop);
  // Below 0, Word keeps the text at this place whatever the header needs.
  const held = (room: number, isHeld: boolean) =>
    isHeld ? -Math.max(1, twips(room)) : twips(Math.max(0, room));
  const topMargin = held(top, headerBottom > top - LINE);
  const bottomMargin = held(height - limit, footerTop < limit + LINE);
  const [header, footer] = [
    Number.isFinite(headerTop) ? headerTop : 28,
    Number.isFinite(footerBottom) ? height - footerBottom : 28,
  ].map((room) => twips(Math.max(0, room)));
  const references = own.map(
    ({ kind, type, part }) => `<w:${kind}Reference w:type="${type}" r:id="${part.link}"/>`,
  );
  const numbers = [
    section.numberStyle === undefined ? '' : ` w:fmt="${FORMATS[section.numberStyle]}"`,
    section.startNumber === undefined ? '' : ` w:start="${String(section.startNumber)}"`,
  ].join('');
  return (
    `<w:sectPr>${references.join('')}${mark('type', startsPage ? 'nextPage' : 'continuous')}` +
    `<w:pgSz w:w="${String(twips(width))}" w:h="${String(twips(height))}"${width > height ? ' w:orient="landscape"' : ''}/>` +
    `<w:pgMar w:top="${String(topMargin)}" w:right="${String(twips(Math.max(0, width - right)))}" w:bottom="${String(bottomMargin)}" w:left="${String(twips(Math.max(0, left)))}" w:header="${String(header)}" w:footer="${String(footer)}" w:gutter="0"/>` +
    `${numbers === '' ? '' : `<w:pgNumType${numbers}/>`}${columnsXml(columns, direction)}` +
    `${first === undefined ? '' : mark('titlePg')}${direction === 'rtl' ? mark('bidi') : ''}</w:sectPr>`
  );
}

/** The first is the one that is read first: with "bidi" the right one. */
function columnsXml(columns: readonly Box[], direction: WordSection['direction']): string {
  if (columns.length === 1) return '<w:cols w:space="720"/>';
  const all = columns.map(([left, , right], at) => {
    const next = columns[at + 1];
    const space = next === undefined ? 0 : direction === 'rtl' ? left - next[2] : next[0] - right;
    return `<w:col w:w="${String(twips(right - left))}" w:space="${String(twips(Math.max(0, space)))}"/>`;
  });
  return `<w:cols w:num="${String(columns.length)}" w:equalWidth="0">${all.join('')}</w:cols>`;
}
