import type { Block, Box, Direction, DocumentBlocks, PageBlocks } from '@pdf-tools/reading';

/** A block with the column that it was read in. */
export interface Placed {
  readonly block: Block;
  readonly column: Box;
}

/** What stands on one page in the same columns. */
export interface Stretch {
  readonly page: PageBlocks;
  /** Counted from the start of the page: 0 begins it. */
  readonly at: number;
  /** Where the reader saw each column, in the order in which they are read. */
  readonly places: readonly Box[];
  readonly blocks: readonly Block[];
  /** Beside the blocks of another stretch of the page: each stands at its own place. */
  readonly apart?: readonly Placed[];
  /** Where the first block that takes room begins, or the content of the page. */
  readonly top: number;
}

/** Undefined: none. A page can have none, where the ones before it have one. */
export interface Around {
  readonly header: number | undefined;
  readonly footer: number | undefined;
}

export type NumberStyle = NonNullable<NonNullable<PageBlocks['layout']>['number']>['style'];

/** A section of the Word file: pages of one size, with the same margins, columns, headers and footers. */
export interface WordSection {
  readonly startsPage: boolean;
  readonly width: number;
  readonly height: number;
  readonly direction: Direction;
  readonly columns: readonly Box[];
  /** Where its text begins and ends on the page. */
  top: number;
  bottom: number;
  readonly stretches: Stretch[];
  /** Only a section that starts a page has headers and footers of its own. The others take them over. */
  readonly around: Record<'first' | 'odd' | 'even', Around | undefined>;
  /** Where the counting of pages begins anew. */
  readonly startNumber?: number;
  readonly numberStyle: NumberStyle | undefined;
}

const NONE = { first: undefined, odd: undefined, even: undefined };
/** So far apart, two places are still one: the pages of a document are never quite alike. */
const NEAR = 3;
const isNear = (one: number, other: number) => Math.abs(one - other) <= NEAR;
/** So far below the top of its section, the text of a page still belongs to it: with room above it. */
const LOWER = 36;
/** Of a page that says nothing about it. */
const MARGIN = 57;

export interface Plan {
  readonly sections: readonly WordSection[];
  /** Whether pages with an even number have headers of their own. Word asks for all sections at once. */
  readonly hasEven: boolean;
}

/**
 * Word puts an empty page between two pages that both have an even number, or both an odd one, if the pages
 * with an even number have headers of their own (measured). So where the count begins anew like that, no
 * page has, and a section begins wherever the header changes.
 */
export function planOf(document: DocumentBlocks): Plan {
  const plan = planWith(document, true);
  return plan.hasEven && plan.hasSameTwice ? planWith(document, false) : plan;
}

function planWith(
  { pages }: DocumentBlocks,
  mayHaveEven: boolean,
): Plan & { readonly hasSameTwice: boolean } {
  let hasSameTwice = false;
  const sections: WordSection[] = [];
  /** What Word would call the page. */
  let number = 0;
  let style: NumberStyle | undefined;
  for (const page of pages) {
    number++;
    const wanted = number % 2;
    const said = page.layout?.number;
    const isOtherNumber =
      said !== undefined && (said.value !== number || said.style !== (style ?? said.style));
    if (said !== undefined) [number, style] = [said.value, said.style];
    if (page !== pages[0] && number % 2 !== wanted) hasSameTwice = true;
    const slot = mayHaveEven && number % 2 === 0 ? 'even' : 'odd';
    const around: Around = { header: page.layout?.header, footer: page.layout?.footer };
    for (const [at, stretch] of stretchesOf(page).entries()) {
      const { direction, places } = stretch;
      const last = sections.at(-1);
      const starts = at === 0;
      const fits =
        last !== undefined &&
        isNear(last.width, page.width) &&
        isNear(last.height, page.height) &&
        haveSamePlaces(last.columns, places) &&
        (places.length === 1 || (starts && last.direction === direction)) &&
        (!starts ||
          (!isOtherNumber && hasRoomFor(last, topOf(page)) && takes(last, slot, around, page)));
      if (fits) {
        last.stretches.push(stretch);
        if (starts && pagesOf(last) === 2) last.top = Math.min(last.top, topOf(page));
        last.bottom = Math.max(last.bottom, bottomOf(page));
        continue;
      }
      sections.push({
        startsPage: starts,
        width: page.width,
        height: page.height,
        direction,
        columns: places,
        top: topOf(page),
        bottom: bottomOf(page),
        stretches: [stretch],
        around: { ...NONE, ...(starts ? { [slot]: around } : {}) },
        ...(starts && isOtherNumber ? { startNumber: number } : {}),
        numberStyle: style,
      });
    }
  }
  const hasEven = sections.some(
    ({ around: { odd, even } }) => odd !== undefined && even !== undefined && !isSame(odd, even),
  );
  return { sections, hasEven, hasSameTwice };
}

const pagesOf = ({ stretches }: WordSection) =>
  new Set(stretches.map(({ page }) => page.page)).size;

/** Two pages can take the top of the higher one. More would all need room above their text for one of them. */
const hasRoomFor = (section: WordSection, top: number) =>
  isNear(section.top, top) ||
  (top > section.top ? top - section.top : pagesOf(section) === 1 ? section.top - top : Infinity) <=
    LOWER;

const isSame = (one: Around, other: Around) =>
  one.header === other.header && one.footer === other.footer;

/** Whether a page belongs into a section by its header and footer. If so, the section knows of them. */
function takes(section: WordSection, slot: 'odd' | 'even', own: Around, page: PageBlocks): boolean {
  const { around } = section;
  // Text over the whole page and then columns: the headers are those of the section that began it.
  if (around.odd === undefined && around.even === undefined) return false;
  const known = around[slot];
  const count = pagesOf(section);
  if (known === undefined) {
    const other = around[slot === 'odd' ? 'even' : 'odd'];
    if (other !== undefined && !isSame(other, own) && count === 1 && isFirst(section)) {
      around.first = other;
      around[slot === 'odd' ? 'even' : 'odd'] = undefined;
    }
    around[slot] = own;
    return true;
  }
  if (isSame(known, own)) return true;
  // Only its first page was otherwise.
  if (around.first !== undefined || count > 2 || page.page < 2 || !isFirst(section)) return false;
  around.first = known;
  around[slot] = own;
  return true;
}
const isFirst = ({ stretches }: WordSection) =>
  stretches[0]?.page.layout?.isFirstOfItsKind === true;

const haveSamePlaces = (one: readonly Box[], other: readonly Box[]) =>
  one.length === other.length &&
  one.every(([left, , right], at) => {
    const [otherLeft = NaN, , otherRight = NaN] = other[at] ?? [];
    return isNear(left, otherLeft) && isNear(right, otherRight);
  });

type OwnStretch = Stretch & { readonly direction: Direction };

function stretchesOf(page: PageBlocks): OwnStretch[] {
  const { width, height, layout } = page;
  const side = Math.min(MARGIN, width * 0.1);
  const content: Box = layout?.content ?? [side, side, width - side, height - side];
  if (page.sections.length === 0)
    return [{ page, at: 0, places: [content], blocks: [], top: content[1], direction: 'ltr' }];
  const all = page.sections.map(({ columns, places, blocks, direction }, at) => {
    const own = places?.length === columns ? places : evenly(content, columns, direction);
    return { page, at, places: own, blocks, direction, top: firstTop(blocks) ?? content[1] };
  });
  return oneBelowTheOther(all.flatMap(withoutWide).map((own, at) => ({ ...own, at })));
}

/**
 * The tags of a page can put a title or a table that reaches over all columns among their text. Word would
 * break it to the width of one column. What stands wholly above or below the text of the columns is a
 * stretch of its own instead, with one column.
 */
function withoutWide(stretch: OwnStretch): OwnStretch[] {
  const { blocks, places } = stretch;
  if (places.length < 2) return [stretch];
  const known = blocks.flatMap((block) => {
    const box = boxOf(block);
    return box === undefined ? [] : [{ block, box }];
  });
  const mayBeWide = known.filter(({ block, box }) => block.kind !== 'list' && isWide(box, places));
  const others = known.filter((own) => !mayBeWide.includes(own));
  const wide = mayBeWide.filter(({ box }) =>
    others.every((other) => !isBeside(box, [other.box[1], other.box[3]])),
  );
  if (wide.length === 0) return [stretch];
  const middleOf = ([, top, , bottom]: Box) => (top + bottom) / 2;
  const isWideOne = new Set(wide.map(({ block }) => block));
  /** Even numbers are columns, odd ones lie between them. */
  const above = (box: Box) => others.filter((own) => middleOf(own.box) < middleOf(box)).length;
  const cuts = [...new Set(wide.map(({ box }) => above(box)))].toSorted(
    (one, other) => one - other,
  );
  const partOf = (box: Box, isOne: boolean) =>
    isOne ? cuts.indexOf(above(box)) * 2 + 1 : cuts.filter((cut) => cut <= above(box)).length * 2;
  const parts = Map.groupBy(known, ({ block, box }) => partOf(box, isWideOne.has(block)));
  const columns = [...parts].filter(([part]) => part % 2 === 0);
  // Lines and pictures behind the text stand at their own place, whatever stretch they are in.
  const [main] = (columns.length > 0 ? columns : [...parts]).toSorted(
    ([, one], [, other]) => other.length - one.length,
  );
  const whole: Box = [
    Math.min(...places.map(([left]) => left)),
    Math.min(...places.map(([, top]) => top)),
    Math.max(...places.map(([, , right]) => right)),
    Math.max(...places.map(([, , , bottom]) => bottom)),
  ];
  return [...parts]
    .toSorted(([one], [other]) => one - other)
    .map(([part, own]) => {
      const mine = new Set(own.map(({ block }) => block));
      const isOwn = (block: Block) =>
        mine.has(block) || (part === main?.[0] && boxOf(block) === undefined);
      const kept = blocks.filter(isOwn);
      return {
        ...stretch,
        places: part % 2 === 0 ? places : [whole],
        blocks: kept,
        top: firstTop(kept) ?? stretch.top,
      };
    });
}

/** Clearly in two columns, not only over the edge of its own. */
const isWide = ([left, , right]: Box, places: readonly Box[]) =>
  places.filter((place) => Math.min(right, place[2]) - Math.max(left, place[0]) > GAP).length > 1;

/**
 * Word sets one stretch below the other. Of two that stand beside each other the larger one runs, and the
 * other one keeps what is wholly above or below it.
 */
function oneBelowTheOther(all: readonly OwnStretch[]): OwnStretch[] {
  if (all.length < 2 || all.some(({ blocks }) => blocks.some(saysNoPlace))) return [...all];
  const roomOf = ({ blocks }: OwnStretch) =>
    blocks.reduce((sum, block) => {
      const [left, top, right, bottom] = boxOf(block) ?? [0, 0, 0, 0];
      return sum + (right - left) * (bottom - top);
    }, 0);
  const taken: { top: number; bottom: number }[] = [];
  const kept: OwnStretch[] = [];
  const apart: Placed[] = [];
  for (const own of all.toSorted((one, other) => roomOf(other) - roomOf(one))) {
    /** By the free room in which it lies: how many of those that stand are above it. */
    const byGap = Map.groupBy(own.blocks, (block) => {
      const box = boxOf(block);
      if (box === undefined) return -1;
      const isAtSide = taken.some(({ top, bottom }) => isBeside(box, [top, bottom]));
      const above = taken.filter(({ top, bottom }) => (top + bottom) / 2 < (box[1] + box[3]) / 2);
      return isAtSide ? -2 : above.length;
    });
    const free = [...byGap].filter(([gap]) => gap >= 0);
    const [most] = free.toSorted(([, one], [, other]) => other.length - one.length);
    const isKept = (block: Block) => boxOf(block) === undefined || most?.[1].includes(block);
    const blocks = own.blocks.filter(isKept);
    const areDrawn = blocks.every((block) => boxOf(block) === undefined);
    for (const block of own.blocks) {
      if (isKept(block) && !areDrawn) continue;
      const box = boxOf(block) ?? [0, 0, 0, 0];
      const middle = (box[0] + box[2]) / 2;
      const column =
        own.places.find(([left, , right]) => middle >= left - 6 && middle <= right + 6) ??
        own.places[0];
      if (column !== undefined) apart.push({ block, column });
    }
    if (areDrawn) continue;
    const boxes = blocks.flatMap((block): Box[] => {
      const box = boxOf(block);
      return box === undefined ? [] : [box];
    });
    if (boxes.length > 0)
      taken.push({
        top: Math.min(...boxes.map(([, top]) => top)),
        bottom: Math.max(...boxes.map(([, , , bottom]) => bottom)),
      });
    kept.push({ ...own, blocks, top: firstTop(blocks) ?? own.top });
  }
  // Nothing but drawings: there is nothing to stand beside.
  if (kept.length === 0) return [...all];
  const inOrder = kept.toSorted((one, other) => one.top - other.top);
  return inOrder.map((own, at) => ({
    ...own,
    at,
    ...(at === 0 && apart.length > 0 ? { apart } : {}),
  }));
}

/** Two stretches that touch may overlap by a line, but not by the whole of a small one. */
const BESIDE = 8;
const isBeside = ([, top, , bottom]: Box, [from, to]: readonly [number, number]) =>
  Math.min(bottom, to) - Math.max(top, from) > Math.min(BESIDE, (bottom - top) / 2);

const saysNoPlace = (block: Block) =>
  block.kind !== 'rule' && block.kind !== 'picture' && boxOf(block) === undefined;

/** Between two columns whose places nobody knows. */
const GAP = 24;
function evenly([left, top, right, bottom]: Box, count: number, direction: Direction): Box[] {
  const wide = (right - left - GAP * (count - 1)) / count;
  const all = Array.from({ length: count }, (_, at): Box => {
    const from = left + at * (wide + GAP);
    return [from, top, from + wide, bottom];
  });
  return direction === 'rtl' ? all.reverse() : all;
}

function firstTop(blocks: readonly Block[]): number | undefined {
  const tops = blocks.flatMap((block) => boxOf(block)?.[1] ?? []);
  return tops.length === 0 ? undefined : Math.min(...tops);
}

/** Where a block stands. Undefined if it does not say so, or if it takes no room. */
export function boxOf(block: Block): Box | undefined {
  switch (block.kind) {
    case 'heading':
    case 'paragraph':
    case 'table':
      return block.layout?.box;
    case 'list': {
      const boxes = block.items.flatMap(({ layout }) => (layout === undefined ? [] : [layout.box]));
      if (boxes.length === 0) return undefined;
      const [first, second, third, fourth] = [0, 1, 2, 3].map((side) =>
        boxes.map((box) => box[side] ?? 0),
      );
      return [
        Math.min(...(first ?? [])),
        Math.min(...(second ?? [])),
        Math.max(...(third ?? [])),
        Math.max(...(fourth ?? [])),
      ];
    }
    case 'picture':
      return block.stands === undefined || block.stands === 'line' ? block.box : undefined;
    case 'rule':
      return undefined;
  }
}

const topOf = (page: PageBlocks): number => {
  const [first] = stretchesOf(page);
  const content = page.layout?.content[1] ?? first?.top ?? MARGIN;
  return Math.max(0, Math.min(content, first?.top ?? content));
};
const bottomOf = (page: PageBlocks): number => {
  const all = page.sections.flatMap(({ blocks }) =>
    blocks.flatMap((block) => (block.kind === 'rule' ? block.box[3] : (boxOf(block)?.[3] ?? []))),
  );
  return Math.max(page.layout?.content[3] ?? 0, ...all);
};
