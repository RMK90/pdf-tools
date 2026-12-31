import type {
  Block,
  DocumentBlocks,
  FontFacts,
  Furniture,
  List,
  PageBlocks,
  PageLayout,
  Section,
} from '../blocks.ts';
import type { Box } from '../letter.ts';
import { lettersLike } from './document.ts';
import { isSameFurniture, withFields, type LooseFurniture } from './furniture.ts';
import { round } from './ground.ts';
import { looseOf, textsIn } from './loose-text.ts';
import type { LoosePage } from './page.ts';
import { around, sizeKey } from './parts.ts';
import { isStretched, placedIn, type Column } from './place.ts';

/** The document with everything in its place. Only now the pages can be compared. */
export function withLayout(
  document: DocumentBlocks,
  loose: readonly LoosePage[],
  fonts: ReadonlyMap<number, FontFacts> = new Map(),
): DocumentBlocks {
  const { pages } = document;
  const { pages: marked, numbers } = withFields(loose.map(({ furniture = {} }) => furniture));
  const leading = leadingIn(pages);
  const contents = contentsOf(pages, loose);
  const furniture: Furniture[] = [];
  const inItsLetters = lettersLike(document);
  const numberOf = (own: LooseFurniture | undefined, content: Box): number | undefined => {
    if (own === undefined) return undefined;
    const [left, , right] = content;
    const { blocks } = placedIn(inItsLetters(own.blocks as readonly Block[]), [
      { left, right, top: own.box[1], leading },
    ]);
    const made: Furniture = {
      why: own.why,
      box: own.box.map(round) as unknown as Box,
      blocks: blocks.filter((block): block is Exclude<Block, List> => block.kind !== 'list'),
    };
    // Odd and even pages can have two of them.
    const known = furniture.findLastIndex((other) => isSameFurniture(other, made));
    return known < 0 ? furniture.push(made) - 1 : known;
  };
  const named = loose.map((_, at) => {
    const content = contents[at] ?? ([0, 0, 1, 1] as const);
    return {
      header: numberOf(marked[at]?.header, content),
      footer: numberOf(marked[at]?.footer, content),
    };
  });
  const columnsOn = columnsOver(pages);
  const placed = pages.map((page, at): PageBlocks => {
    const content = contents[at] ?? ([0, 0, page.width, page.height] as const);
    const { header, footer } = named[at] ?? {};
    const number = numbers[at];
    const layout: PageLayout = {
      content,
      ...(header === undefined ? {} : { header }),
      ...(footer === undefined ? {} : { footer }),
      ...(isFirst(named, at) ? { isFirstOfItsKind: true } : {}),
      ...(number === undefined ? {} : { number }),
    };
    return { ...page, sections: placedSections(page, content, leading, columnsOn(at)), layout };
  });
  return {
    ...document,
    pages: withTablesJoined(placed),
    fonts,
    furniture: new Map(furniture.entries()),
  };
}

interface Named {
  readonly header: number | undefined;
  readonly footer: number | undefined;
}
/** The pages after it have the same as each other, or every other one, and this one has not. */
function isFirst(named: readonly Named[], at: number): boolean {
  const isSame = (one: number, other: number) =>
    named[one] !== undefined &&
    named[other] !== undefined &&
    named[one].header === named[other].header &&
    named[one].footer === named[other].footer;
  const hasAny = (page: number) =>
    named[page]?.header !== undefined || named[page]?.footer !== undefined;
  if (isSame(at, at + 1) || isSame(at, at + 2) || !hasAny(at + 1)) return false;
  // A page among others of one kind, such as one with a picture alone, begins nothing.
  if (at > 0 && (isSame(at - 1, at + 1) || isSame(at - 2, at) || isSame(at - 1, at))) return false;
  return at === 0 || isSame(at + 1, at + 2) || isSame(at + 1, at + 3);
}

/** So many texts of one size say little, and only what is usual is taken from them. Shares of the size. */
const [FEW, USUAL, MOST_ROOM] = [3, 1.3, 1.6];

/** How far apart lines of each size stand in most paragraphs. */
function leadingIn(pages: readonly PageBlocks[]): (size: number) => number | undefined {
  const steps = new Map<number, number[]>();
  for (const { sections } of pages)
    for (const { blocks } of sections)
      for (const { layout } of textsIn(blocks)) {
        const loose = layout === undefined ? undefined : looseOf({ layout });
        if (loose === undefined || loose.lines < 2) continue;
        const key = sizeKey(loose.spans[0]?.size ?? 0);
        const own = steps.get(key) ?? [];
        if (own.length === 0) steps.set(key, own);
        own.push(loose.lineHeight);
      }
  const usual = new Map(
    [...steps].map(([size, all]) => {
      const sorted = all.toSorted((a, b) => a - b);
      const most = all.length < FEW ? USUAL : MOST_ROOM;
      return [size, { own: sorted[Math.floor(sorted.length / 2)] ?? 0, most }] as const;
    }),
  );
  return (size) => {
    const found = usual.get(sizeKey(size));
    // Lines with much room between them say nothing about a line alone, and a few texts less than many.
    return found === undefined || found.own > size * found.most ? undefined : found.own;
  };
}

/* ---- Where the text of the pages stands ---- */

function contentsOf(pages: readonly PageBlocks[], loose: readonly LoosePage[]): Box[] {
  const own = pages.map((page): Box | undefined => {
    const boxes = page.sections.flatMap(({ blocks }) => [
      ...textsIn(blocks).flatMap(({ layout }) => {
        const text = layout === undefined ? undefined : looseOf({ layout });
        if (text === undefined) return [];
        // Also what stands in the next column.
        const [left, , right] = around(text.spans.map((s): Box => [s.left, 0, s.right, 0]));
        const lines = text.spans.map(({ baseline }) => baseline);
        const { lineHeight } = text;
        return [
          [
            left,
            Math.min(...lines) - lineHeight * 0.8,
            right,
            Math.max(...lines) + lineHeight * 0.2,
          ] as const,
        ];
      }),
      ...blocks.flatMap((block) =>
        block.kind === 'table' && block.layout !== undefined ? [block.layout.box] : [],
      ),
    ]);
    // A line in the header or the footer reaches from margin to margin.
    if (boxes.length > 0) {
      const all = around(boxes);
      const { header, footer } = loose[page.page]?.furniture ?? {};
      const lines = [...(header?.blocks ?? []), ...(footer?.blocks ?? [])].flatMap((block) =>
        block.kind === 'rule' &&
        block.box[0] > all[0] - 40 &&
        block.box[2] < all[2] + page.width / 4
          ? [block.box]
          : [],
      );
      const [left, , right] = around([all, ...lines]);
      return [left, all[1], right, all[3]];
    }
    const pictures = page.sections.flatMap(({ blocks }) =>
      blocks.flatMap((block) => (block.kind === 'picture' ? [block.box] : [])),
    );
    return pictures.length > 0 ? around(pictures) : undefined;
  });
  return pages.map(({ width, height }, at): Box => {
    const same = (parity: boolean) =>
      own.flatMap((box, nth) => {
        const other = pages[nth];
        return box !== undefined &&
          other !== undefined &&
          Math.abs(other.width - width) < 1 &&
          Math.abs(other.height - height) < 1 &&
          (!parity || nth % 2 === at % 2)
          ? [box]
          : [];
      });
    // Books have other margins on the left pages than on the right ones.
    const all = same(own.length > 5);
    const mine = own[at];
    const usual = [0, 1, 2, 3].map((side) =>
      usualSide(
        all.map((box) => box[side] ?? 0),
        side < 2,
      ),
    );
    const [left, top, right, bottom] = [0, 1, 2, 3].map((side) => {
      const [here, there] = [mine?.[side], usual[side]];
      if (here === undefined)
        return there ?? [width * 0.12, height * 0.1, width * 0.88, height * 0.9][side] ?? 0;
      if (there === undefined) return here;
      return side < 2 ? Math.min(here, there) : Math.max(here, there);
    }) as [number, number, number, number];
    const { header, footer } = loose[at]?.furniture ?? {};
    const from = Math.min(mine?.[1] ?? Infinity, Math.max(top, header?.box[3] ?? 0));
    const to = Math.max(mine?.[3] ?? 0, Math.min(bottom, footer?.box[1] ?? height));
    return [left, Number.isFinite(from) ? from : top, right, to].map(round) as unknown as Box;
  });
}

/** The furthest out that several pages reach. One page alone can have something that stands out. */
function usualSide(values: readonly number[], isLeast: boolean): number | undefined {
  const sorted = values.toSorted((a, b) => (isLeast ? a - b : b - a));
  const enough = Math.max(2, values.length * 0.15);
  return sorted.find(
    (value) => sorted.filter((other) => Math.abs(other - value) < 3).length >= enough,
  );
}

/** In points: how much further the same column can reach on another page, and what stays between two. */
const COLUMN = { reach: 36, gap: 4 };

/** Columns reach as far out as the same ones on other pages, whose lines can be longer. */
function columnsOver(pages: readonly PageBlocks[]) {
  const all = pages.flatMap(({ page, width, height, sections }) =>
    sections.flatMap(({ columns, places = [] }) =>
      columns > 1 && places.length > 1 ? [{ page, width, height, places }] : [],
    ),
  );
  const isMany = pages.length > 5;
  return (at: number) =>
    (places: readonly Box[]): readonly Box[] => {
      const own = pages[at];
      const near = all.filter(
        (other) =>
          other.places.length === places.length &&
          Math.abs(other.width - (own?.width ?? 0)) < 1 &&
          Math.abs(other.height - (own?.height ?? 0)) < 1 &&
          (!isMany || other.page % 2 === at % 2) &&
          other.places.every((place, nth) => {
            const [left, , right] = places[nth] ?? place;
            return (
              Math.abs(place[0] - left) < COLUMN.reach && Math.abs(place[2] - right) < COLUMN.reach
            );
          }),
      );
      const wide = places.map((place, nth): Box => {
        const side = (which: 0 | 2) =>
          usualSide(
            near.map((other) => other.places[nth]?.[which] ?? 0),
            which === 0,
          ) ?? place[which];
        return [Math.min(place[0], side(0)), place[1], Math.max(place[2], side(2)), place[3]];
      });
      const isApart = wide.every((one, nth) =>
        wide.every(
          (other, more) =>
            more <= nth || other[0] >= one[2] + COLUMN.gap || other[2] <= one[0] - COLUMN.gap,
        ),
      );
      return isApart ? wide : places;
    };
}

/* ---- The blocks in their columns ---- */

function placedSections(
  { sections }: PageBlocks,
  content: Box,
  leading: Column['leading'],
  widened: (places: readonly Box[]) => readonly Box[],
): Section[] {
  const [left, top, right] = content;
  let from = top;
  return sections.map((section) => {
    const places =
      section.columns > 1 && section.places !== undefined && section.places.length > 1
        ? widened(section.places)
        : [content];
    const columnAt = (box: Box): number => {
      const shared = places.map((place) => Math.min(place[2], box[2]) - Math.max(place[0], box[0]));
      return shared.indexOf(Math.max(...shared));
    };
    const texts = textsIn(section.blocks).flatMap(({ layout }) =>
      layout === undefined ? [] : (looseOf({ layout }) ?? []),
    );
    const columns = places.map((place, at): Column => ({
      left: places.length > 1 ? place[0] : left,
      right: places.length > 1 ? place[2] : right,
      top: from,
      isJustified: isStretched(
        texts.filter(({ box }) => columnAt(box) === at).map(({ spans }) => spans),
        section.direction === 'rtl',
      ),
      ...(leading === undefined ? {} : { leading }),
    }));
    const { blocks, bottoms } = placedIn(section.blocks, columns, columnAt);
    const start = from;
    from = Math.max(from, ...bottoms);
    return {
      ...section,
      // A table over two columns can look like one more.
      columns: columns.length,
      blocks,
      places: columns.map((own): Box => [
        round(own.left),
        round(start),
        round(own.right),
        round(from),
      ]),
    };
  });
}

/** In points: columns of one table on two pages. */
const SAME = 4;

/** A table at the end of a page and one like it at the beginning of the next are one. */
function withTablesJoined(pages: readonly PageBlocks[]): PageBlocks[] {
  return pages.map((page, at) => {
    const before = pages[at - 1]?.sections.at(-1)?.blocks.at(-1);
    const [section, ...sections] = page.sections;
    const [first, ...blocks] = section?.blocks ?? [];
    if (section === undefined || first?.kind !== 'table' || before?.kind !== 'table') return page;
    const { layout } = first;
    if (layout === undefined || before.layout === undefined) return page;
    const edges = ({ columns, layout: own }: typeof first) => {
      const [left = 0, , right = 0] = own?.box ?? [];
      let sum = left;
      return columns.map((share) => (sum += share * (right - left)));
    };
    const [one, other] = [edges(before), edges(first)];
    const isSame =
      one.length === other.length &&
      Math.abs(before.layout.box[0] - layout.box[0]) < SAME &&
      one.every((place, nth) => Math.abs(place - (other[nth] ?? 0)) < SAME);
    if (!isSame) return page;
    const joined = { ...first, layout: { ...layout, continues: 'table' as const } };
    return { ...page, sections: [{ ...section, blocks: [joined, ...blocks] }, ...sections] };
  });
}
