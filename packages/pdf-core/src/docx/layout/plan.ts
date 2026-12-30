import type { Block, Box, Direction, DocumentBlocks, PageBlocks } from '@pdf-tools/reading';

/** What stands on one page in the same columns. */
export interface Stretch {
  readonly page: PageBlocks;
  /** Counted from the start of the page: 0 begins it. */
  readonly at: number;
  /** Where the reader saw each column, in the order in which they are read. */
  readonly places: readonly Box[];
  readonly blocks: readonly Block[];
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
  readonly top: number;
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
/** Of a page that says nothing about it. */
const MARGIN = 57;

export interface Plan {
  readonly sections: readonly WordSection[];
  /** Whether pages with an even number have headers of their own. Word asks for all sections at once. */
  readonly hasEven: boolean;
}

export function planOf({ pages }: DocumentBlocks): Plan {
  const sections: WordSection[] = [];
  /** What Word would call the page. */
  let number = 0;
  let style: NumberStyle | undefined;
  for (const page of pages) {
    number++;
    const said = page.layout?.number;
    const isOtherNumber =
      said !== undefined && (said.value !== number || said.style !== (style ?? said.style));
    if (said !== undefined) [number, style] = [said.value, said.style];
    const slot = number % 2 === 0 ? 'even' : 'odd';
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
          (!isOtherNumber && isNear(last.top, topOf(page)) && takes(last, slot, around, page)));
      if (fits) {
        last.stretches.push(stretch);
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
  return { sections, hasEven };
}

const isSame = (one: Around, other: Around) =>
  one.header === other.header && one.footer === other.footer;

/** Whether a page belongs into a section by its header and footer. If so, the section knows of them. */
function takes(section: WordSection, slot: 'odd' | 'even', own: Around, page: PageBlocks): boolean {
  const { around } = section;
  // Text over the whole page and then columns: the headers are those of the section that began it.
  if (around.odd === undefined && around.even === undefined) return false;
  const known = around[slot];
  const count = new Set(section.stretches.map(({ page: one }) => one.page)).size;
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
  return page.sections.map(({ columns, places, blocks, direction }, at) => {
    const own = places?.length === columns ? places : evenly(content, columns, direction);
    return { page, at, places: own, blocks, direction, top: firstTop(blocks) ?? content[1] };
  });
}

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
    blocks.flatMap((block) => boxOf(block)?.[3] ?? []),
  );
  return Math.max(page.layout?.content[3] ?? 0, ...all);
};
