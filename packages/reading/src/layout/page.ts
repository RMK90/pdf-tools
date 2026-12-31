import type { LeftOut, PageBlocks, PageNote, Section } from '../blocks.ts';
import { clustersOf, type Cluster } from '../clusters.ts';
import { bestCut, sidesOf } from '../columns.ts';
import type { Box, Letter } from '../letter.ts';
import type { Row } from '../lines.ts';
import { blockOf, directionOf, type LooseBlock } from './blocks.ts';
import { cutLines } from './cut-lines.ts';
import type { Draft, Edges, ObjectDraft, TextDraft } from './drafts.ts';
import { freeTables, joinedToHead } from './free-tables.ts';
import type { PageFurniture } from './furniture.ts';
import type { Ground } from './ground.ts';
import {
  clustersIn,
  gridsOf,
  outermost,
  tableIn,
  withTurned,
  type GridTable,
  type Turned,
} from './grids.ts';
import { Later } from './later.ts';
import type { LayoutReader } from './layout-reader.ts';
import {
  groupOf,
  isInk,
  isRtlPage,
  isRtlText,
  lettersIn,
  textIn,
  textOfLine,
  type Line,
} from './lines.ts';
import { edgesOf, goesOnIn, isFullAtEnd, paragraphsOf, partsBelow } from './paragraphs.ts';
import {
  around,
  boxOf,
  holds,
  isTag,
  mostCommon,
  sizeKey,
  type PageParts,
  type PlacedDrawing,
  type PlacedPicture,
  type Tag,
  type TagChild,
  turned,
} from './parts.ts';
import { typed } from './runs.ts';
import { pictureBlock, ruledTable } from './tables.ts';
import { refined } from './refine.ts';
import { withRowsBelow } from './rows-below.ts';
import { fromTags, hasBlocks } from './tags.ts';
import { bandedTables, rowOf, withTabs, type Banded } from './text-tables.ts';
import { rowsOf } from './spaces.ts';

/** A page on which all text stands upright, whichever way most of it runs on the page itself. */
export interface UprightPage {
  readonly parts: PageParts;
  readonly clusters: readonly Cluster[];
  readonly rows: readonly Row[];
  /** Text that runs another way, behind the text as decoration, or too small for any eye. */
  readonly aside: readonly (readonly Cluster[])[];
  /** Of these, what stands at a right angle to the text: it can be a name in a table. */
  readonly turned: Turned;
  readonly rules: readonly Box[];
  readonly dots: readonly Box[];
  readonly pictures: readonly TurnedPicture[];
  readonly tags: Tag | undefined;
  readonly box: Box;
  readonly isRtl: boolean;
  /** How the lines near the edges look, with their height, to find them on the next pages again. */
  readonly edgeLines: ReadonlySet<string>;
  /** Only with the layout: what is drawn on the page, and the code that knows what to do with it. */
  readonly look?: { readonly ground: Ground; readonly reader: LayoutReader };
}
/** Where a picture stands among the letters, and what it is on the page. */
export interface TurnedPicture {
  readonly own: PlacedPicture;
  readonly box: Box;
  /** Of a drawing, which takes no room among the text. */
  readonly stands?: PlacedDrawing['stands'];
}

/** What a page says before the whole file has been read. */
export interface LoosePage extends Omit<PageBlocks, 'sections'> {
  readonly sections: readonly LooseSection[];
  /** Letters by their size. */
  readonly sizes: ReadonlyMap<number, number>;
  /** The paragraphs that could go on from the page before, and on the next. */
  readonly first?: TextDraft;
  readonly last?: TextDraft;
  /** Only with the layout. */
  readonly furniture?: PageFurniture;
}
export interface LooseSection extends Omit<Section, 'blocks'> {
  readonly blocks: readonly LooseBlock[];
}

/** In points. Letters as large as a third of a page are decoration, and nobody sees the smallest. */
const DECORATION = 150;
const SEEN = 1;
/** Shares of the height of a page. */
const EDGE = 0.12;

export function uprightPage(own: PageParts, reader?: LayoutReader): UprightPage {
  const parts = reader === undefined ? own : reader.forLayout(own);
  const turns = new Map<number, Letter[]>();
  for (const letter of parts.letters) {
    const isAside = letter.size >= DECORATION || letter.size < SEEN;
    const turn = isAside ? NaN : letter.turn;
    const same = turns.get(turn);
    if (same === undefined) turns.set(turn, [letter]);
    else same.push(letter);
  }
  const [main] = [...turns]
    .filter(([turn]) => !Number.isNaN(turn))
    .sort(([, a], [, b]) => b.length - a.length);
  const turn = main?.[0] ?? 0;
  const clusters = onTheirLine(withInitials(clustersOf(main?.[1] ?? [])));
  const box = turned([0, 0, parts.width, parts.height], -turn);
  const rows = rowsOf(clusters);
  const others = [...turns].flatMap(([own, letters]) =>
    own === turn ? [] : [{ by: own - turn, clusters: clustersOf(letters) }],
  );
  return {
    parts,
    clusters,
    rows,
    aside: others.map((own) => own.clusters),
    turned: new Map(
      others
        .filter(({ by }) => Math.abs(Math.cos((by * Math.PI) / 90) + 1) < 0.001)
        .flatMap(({ by, clusters: own }) =>
          own.map((one) => [one, turned(boxOf(one), by)] as const),
        ),
    ),
    rules: parts.rules.map((rule) => turned(rule, -turn)),
    dots: parts.dots.map((dot) => turned(dot, -turn)),
    pictures: [
      ...parts.pictures.map((own, at) => ({ own, box: turned(own.box, -turn), at: at + 0.5 })),
      ...(parts.drawings ?? []).map((own) => ({
        ...{ own, box: turned(own.box, -turn), stands: own.stands, at: own.picturesBefore },
      })),
    ]
      .sort((one, other) => one.at - other.at)
      .map((one, at, all) =>
        isUnderDrawing(one, all.slice(at + 1)) ? { ...one, stands: 'behind' } : one,
      ),
    tags: parts.tags === undefined ? undefined : turnedTag(parts.tags, -turn),
    box,
    isRtl: isRtlPage(clusters),
    edgeLines: new Set(
      rows.flatMap((row) => {
        const top = topOf(row);
        return edgeAt(top, box) === undefined ? [] : [edgeKey(row, top, reader !== undefined)];
      }),
    ),
    ...(reader === undefined
      ? {}
      : { look: { ground: reader.groundOf(parts.shapes ?? [], parts.pictures), reader } }),
  };
}

function turnedTag(tag: Tag, degrees: number): Tag {
  if (degrees === 0) return tag;
  const children = tag.children.map((child): TagChild =>
    isTag(child) ? turnedTag(child, degrees) : 'picture' in child ? child : turned(child, degrees),
  );
  return { ...tag, children };
}

/**
 * A large first letter, or a sign such as a warning, can reach down over several lines. It is put on the
 * first of them: on its own line, the last of them, it would draw all of them into one.
 */
function withInitials(clusters: readonly Cluster[]): Cluster[] {
  const body = mostCommon(clusters.filter(isInk).map(({ size }) => sizeKey(size))) ?? 0;
  return clusters.map((one) => {
    if (!isInk(one) || one.size < body * 2) return one;
    // The letters of a large heading beside a column of text stand with others.
    const isAlone = !clusters.some(
      (other) =>
        other !== one &&
        isInk(other) &&
        other.size === one.size &&
        Math.abs(other.baseline - one.baseline) < 1 &&
        Math.max(other.left - one.right, one.left - other.right) < one.size * 0.6,
    );
    if (!isAlone) return one;
    const beside = clusters.filter(
      (other) =>
        isInk(other) &&
        other.size <= one.size / 2 &&
        other.baseline > one.baseline - one.size &&
        other.baseline < one.baseline + other.size * 0.35 &&
        other.left < one.right + one.size &&
        other.right > one.left - one.size,
    );
    const first = Math.min(...beside.map(({ baseline }) => baseline));
    const last = Math.max(...beside.map(({ baseline }) => baseline));
    return last > first + body * 0.8 ? { ...one, baseline: first, size: body } : one;
  });
}

/** A small number above or below a line is put on it, or it would be read as a line of its own. */
function onTheirLine(clusters: readonly Cluster[]): Cluster[] {
  const NEXT = 6;
  const larger = clusters.map((one, at) => {
    if (!isInk(one)) return undefined;
    for (let by = 1; by <= NEXT; by++)
      for (const other of [clusters[at - by], clusters[at + by]]) {
        if (other === undefined || !isInk(other) || one.size >= other.size * 0.8) continue;
        const gap = Math.max(other.left - one.right, one.left - other.right);
        const isBeside =
          gap < other.size * NEXT * 0.35 &&
          one.baseline > other.baseline - other.size * 0.7 &&
          one.baseline < other.baseline + other.size * 0.4;
        if (isBeside) return other;
      }
    return undefined;
  });
  // Words under a large letter, as "(Rev. March 2024)" under "W-9", are no number of it: only the first of
  // their letters would go to its line.
  for (let from = 0; from < clusters.length;) {
    let to = from + 1;
    const isSame = (one: Cluster | undefined, other: Cluster | undefined) =>
      one?.baseline === other?.baseline && one?.size === other?.size;
    while (to < clusters.length && isSame(clusters[from], clusters[to])) to++;
    const own = clusters.slice(from, to).filter(isInk);
    const [left, right] = [
      Math.min(...own.map((one) => one.left)),
      Math.max(...own.map((one) => one.right)),
    ];
    const isUnder = larger.slice(from, to).some((other) => {
      const most = (other?.size ?? 0) * 0.2;
      return other !== undefined && left < other.left - most && right > other.left + most;
    });
    // The numbers of a formula follow each other in the file, too, but stand far apart.
    const areWords = own.every((one, at) => {
      const before = own[at - 1] ?? one;
      return Math.max(one.left - before.right, before.left - one.right) < 1.5 * one.size;
    });
    if (own.length > NEXT && isUnder && areWords) larger.fill(undefined, from, to);
    from = to;
  }
  const lines = clusters.map((one, at) => {
    const other = larger[at];
    return other === undefined ? one : { ...one, baseline: other.baseline };
  });
  return withWholeNumbers(clusters, lines);
}

/** The numbers of several notes, "14,15,16", reach further from their word than that. They stay together. */
function withWholeNumbers(clusters: readonly Cluster[], lines: readonly Cluster[]): Cluster[] {
  const out = [...lines];
  for (let from = 0; from < clusters.length;) {
    const first = clusters[from];
    let to = from + 1;
    if (first !== undefined && IN_NUMBERS.test(first.text)) {
      const isNext = (one: Cluster | undefined, last: Cluster | undefined) =>
        one !== undefined &&
        last !== undefined &&
        IN_NUMBERS.test(one.text) &&
        one.size === first.size &&
        one.baseline === first.baseline &&
        Math.max(one.left - last.right, last.left - one.right) < one.size * 0.5;
      while (isNext(clusters[to], clusters[to - 1])) to++;
      const moved = lines.slice(from, to).find((one, at) => one !== clusters[from + at]);
      if (moved !== undefined)
        for (let at = from; at < to; at++) {
          const own = lines[at];
          if (own !== undefined) out[at] = { ...own, baseline: moved.baseline };
        }
    }
    from = to;
  }
  return out;
}
const IN_NUMBERS = /^[\p{Nd}\s,،;؛\-–]$/u;

const topOf = (row: Row) => Math.min(...row.flat().map(({ top }) => top));
export function edgeAt(top: number, [, from, , to]: Box): 'header' | 'footer' | undefined {
  const share = (top - from) / (to - from);
  return share < EDGE ? 'header' : share > 1 - EDGE ? 'footer' : undefined;
}
/** Without its numbers, so that "Page 4" is like "Page 5". */
/** With the layout "iv" alone is a number too: the pages before the first chapter are counted so. */
function edgeKey(row: Row, top: number, isLayout: boolean): string {
  const text = row
    .map(textIn)
    .join(' ')
    .replace(/\p{Nd}+/gu, '#')
    .trim();
  const isRoman = isLayout && /^(?:[ivxlc]+|[IVXLC]+)$/.test(text);
  return `${String(Math.round(top / 4))} ${isRoman ? '#' : text}`;
}

/** Text that stands side by side, or in one column. */
export interface Region {
  /** How many columns stand beside each other. */
  readonly count: number;
  /** In the order in which they are read. One of three columns can have a heading over two of them. */
  readonly columns: readonly (readonly Row[])[];
}

/** From top to bottom. Text over the whole width, then two columns, are two regions. */
function regionsOf(rows: readonly Row[], isRtl: boolean): Region[] {
  if (rows.length === 0) return [];
  const cut = bestCut(rows, isRtl);
  if (cut === undefined) return [{ count: 1, columns: [rows] }];
  const [left, right] = sidesOf(rows, cut);
  const inside = (isRtl ? [right, left] : [left, right]).map((side) => regionsOf(side, isRtl));
  const beside: Region = {
    count: inside.reduce((sum, own) => sum + Math.max(...own.map(({ count }) => count)), 0),
    columns: inside.flat().flatMap(({ columns }) => columns),
  };
  const out: Region[] = [];
  for (const region of [
    ...regionsOf(rows.slice(0, cut.from), isRtl),
    beside,
    ...regionsOf(rows.slice(cut.to), isRtl),
  ]) {
    const last = out.at(-1);
    // Two parts in one column that follow each other are one.
    if (last?.count === 1 && region.count === 1)
      out[out.length - 1] = { count: 1, columns: [[...last.columns, ...region.columns].flat()] };
    else out.push(region);
  }
  return out;
}

/** Where the columns of a region stand. Parts of one that stand below each other are one. */
function placesOf(
  count: number,
  columns: Region['columns'],
  { placedApart }: LayoutReader,
): readonly Box[] {
  const boxes = columns.flatMap((rows) => {
    const inked = rows.flat(2).filter(({ text }) => text.trim() !== '');
    return inked.length === 0 ? [] : [around(inked.map(boxOf))];
  });
  while (boxes.length > count) {
    const shared = (one: Box, other: Box) =>
      (Math.min(one[2], other[2]) - Math.max(one[0], other[0])) /
      Math.min(one[2] - one[0], other[2] - other[0]);
    let best: readonly [one: number, other: number, share: number] = [0, 1, -Infinity];
    for (const [one, a] of boxes.entries())
      for (const [more, b] of boxes.slice(one + 1).entries())
        if (shared(a, b) > best[2]) best = [one, one + 1 + more, shared(a, b)];
    const [one, other] = best;
    boxes[one] = around([boxes[one] as Box, boxes[other] as Box]);
    boxes.splice(other, 1);
  }
  const lines = columns.flat(2).flatMap((part) => {
    const inked = part.filter(isInk);
    return inked.length === 0 ? [] : [around(inked.map(boxOf))];
  });
  return placedApart(boxes, lines);
}

export interface Read {
  readonly source: PageBlocks['source'];
  readonly sections: readonly {
    readonly columns: number;
    readonly drafts: readonly Draft[];
    /** Where the columns stand, in the order in which they are read. */
    readonly places?: readonly Box[];
  }[];
}

/** The blocks of a page. "near" are the pages before and after it, whose edges can hold the same lines. */
export function loosePage(
  page: UprightPage,
  number: number,
  near: readonly UprightPage[],
): LoosePage {
  const { parts, box, isRtl, look } = page;
  const later = new Later();
  const tables = tablesOn(page);
  const free = parts.hasFields
    ? []
    : freeTables(page.rows, isRtl, page.rules).map(({ table }) => table);
  const boxes = [...tables.ruled.map((own) => own.box), ...tables.bands];
  const known = page.rows.flatMap((row) => {
    const top = topOf(row);
    const why = edgeAt(top, box);
    // A table that goes on for pages has the same first row on each.
    if (why !== undefined && boxes.some((own) => isPartOf(row, own, box))) return [];
    // A title and the number of the page above a table without lines are no head of it.
    if (why !== undefined && row.length > 2 && free.some((own) => isPartOf(row, own.box, box)))
      return [];
    const times = near.filter(({ edgeLines }) =>
      [top - 4, top, top + 4].some((at) => edgeLines.has(edgeKey(row, at, look !== undefined))),
    ).length;
    return why !== undefined && times > 0 ? [{ row, why, times }] : [];
  });
  const again =
    look === undefined
      ? undefined
      : look.reader.drawnAgain(page, near, [
          ...tables.ruled.map((own) => own.box),
          ...free.map((own) => own.box),
          // Between two lines far apart there is more than a table: its text says how far that reaches.
          ...tables.banded.map((own) => around(own.clusters.map(boxOf))),
        ]);
  const isDrawn = (why: LeftOut['why']) =>
    [...(again?.pictures ?? []), ...(again?.lines ?? [])].some((one) => one.why === why);
  const sure =
    look === undefined ? known : look.reader.trueEdges(known, page, ({ times }) => times, isDrawn);
  // A page that has nothing else keeps it: then it is the text.
  const edge = sure.length < page.rows.length ? sure : [];
  const gone = new Set(edge.flatMap(({ row }) => row.flat()));
  const isGone = (one: Cluster) =>
    gone.has(one) ||
    (!isInk(one) && edge.some(({ row }) => row.flat()[0]?.baseline === one.baseline));
  const clusters = gone.size === 0 ? page.clusters : page.clusters.filter((one) => !isGone(one));
  const atEdges = later.add(edge.map(({ row }) => ({ rows: [row], isRtl })));
  const tagged = readTags(page, clusters, () => pictures);
  const isHere = new Set(clusters);
  const inCells = new Set(
    tagged?.turned ??
      tables.ruled
        .filter(({ cells }) => cells.some((cell) => cell.clusters.some((one) => isHere.has(one))))
        .flatMap(({ cells }) => cells.flatMap((cell) => cell.turned ?? [])),
  );
  const aside = page.aside
    .map((own) => own.filter((one) => !inCells.has(one)))
    .filter((own) => own.some(isInk))
    .map((own) => later.add([groupOf(own, isRtl)]));
  const atEdge =
    look === undefined || again === undefined
      ? undefined
      : look.reader.drawnAtEdges(
          again,
          page,
          ...look.reader.edgesAndBody(page, edge, tagged?.artifacts ?? []),
        );
  const pictures = page.pictures.filter(
    (own) => !isBehind(own, page) && atEdge?.pictures.some((one) => one.own === own.own) !== true,
  );
  const waiting = tagged?.read ?? readPlaces(page, tables, clusters, pictures, later);
  later.read();
  const read = waiting();
  const byPlaces = (hasTables: boolean) => {
    const aside = new Set(tagged?.artifacts);
    const own = clusters.filter((one) => !aside.has(one));
    const rest = { ...page, clusters: own, rows: rowsOf(own) };
    const last = new Later();
    const places = readPlaces(rest, hasTables ? tablesOn(rest) : NO_TABLES, own, pictures, last);
    last.read();
    return places();
  };
  const isCut = () => tagged !== undefined && read.sections.some(({ drafts }) => cutLines(drafts));
  const { source, sections } =
    look !== undefined && tagged !== undefined
      ? look.reader.orderlyRead(read, byPlaces)
      : isCut()
        ? byPlaces(true)
        : read;

  const text = (lines: readonly Line[]) => lines.map(textOfLine).join('\n');
  const leftOut = [
    ...edge.map(({ why }, at): LeftOut => ({ text: text(atEdges()[at] ?? []), why })),
    ...(tagged?.atEdge() ?? []).map(({ line, why }) => ({ text: textOfLine(line), why })),
    ...aside.map((lines): LeftOut => ({ text: text(lines().flat()), why: 'margin' })),
  ]
    .map((own) => ({ ...own, text: typed(own.text) }))
    // With the layout, headers and footers are kept as such.
    .filter((own) => own.text.trim() !== '' && (look === undefined || own.why === 'margin'));
  const furniture =
    look === undefined || atEdge === undefined
      ? undefined
      : look.reader.furnitureHere(
          look.ground,
          [
            ...edge.flatMap(({ why }, at) => (atEdges()[at] ?? []).map((line) => ({ line, why }))),
            ...(tagged?.atEdge() ?? []),
          ],
          atEdge,
        );

  const drafts = sections.flatMap((section) => section.drafts);
  const sizes = new Map<number, number>();
  for (const one of clusters)
    if (isInk(one)) sizes.set(sizeKey(one.size), (sizes.get(sizeKey(one.size)) ?? 0) + 1);
  const [first, last] = [slim(drafts[0], 0), slim(drafts.at(-1), -1)];
  const looseSections = sections
    .map(({ columns, drafts: own, places }) => ({
      columns,
      direction: directionOf(isRtl),
      blocks: own.flatMap((draft): LooseBlock[] => {
        if (draft.kind === 'text' && look !== undefined) return look.reader.blocksOfColumns(draft);
        if (draft.kind === 'object') return [draft.block];
        const block = blockOf(draft);
        return block === undefined ? [] : [block];
      }),
      ...(places === undefined ? {} : { places }),
    }))
    .filter(({ blocks }) => blocks.length > 0);
  return {
    page: number,
    width: parts.width,
    height: parts.height,
    source,
    sections:
      look === undefined
        ? looseSections
        : look.reader.withLooks(looseSections, look.ground, {
            page: box,
            direction: directionOf(isRtl),
            layerOf: ({ picture, box: place }) => {
              const layer = page.pictures.findIndex(
                ({ own }) =>
                  own.picture === picture && own.box.every((side, at) => side === place[at]),
              );
              return layer < 0 ? {} : { layer };
            },
            // The scan that a text was read from says the same again.
            behind:
              parts.hasUnseenText === true
                ? []
                : page.pictures.flatMap((own, layer) =>
                    isBehind(own, page) &&
                    atEdge?.pictures.some((one) => one.own === own.own) !== true
                      ? [{ ...pictureBlock(own.own), layer, stands: own.stands ?? 'behind' }]
                      : [],
                  ),
          }),
    leftOut,
    notes: notesOf(page, drafts),
    sizes,
    ...(first === undefined ? {} : { first }),
    ...(last === undefined ? {} : { last }),
    ...(furniture === undefined ? {} : { furniture }),
  };
}

interface Tables {
  readonly ruled: readonly GridTable[];
  readonly banded: readonly Banded[];
  /** Between which lines there may be tables, also those that the words show better. */
  readonly bands: readonly Box[];
}
const NO_TABLES: Tables = { ruled: [], banded: [], bands: [] };
function tablesOn({ rules, clusters, isRtl, parts, look, turned: aside }: UprightPage): Tables {
  if (parts.tables !== undefined)
    return { ...NO_TABLES, ruled: parts.tables.tablesIn(rules, clusters) };
  const ruled = outermost(
    gridsOf(rules).flatMap((grid) => {
      const table = tableIn(grid, clustersIn(grid.box, clusters), aside);
      return table === undefined ? [] : [withTurned(refined(withTurned(table, aside)), aside)];
    }),
  );
  const taken = new Set(ruled.flatMap(({ cells }) => cells.flatMap((cell) => cell.clusters)));
  const banded = bandedTables(
    rules,
    clusters.filter((one) => !taken.has(one)),
  );
  // Lines can part a page and not a table. Where the words show one, they say more.
  const read = banded.filter(
    ({ clusters: own }) => parts.hasFields || freeTables(rowsOf(own), isRtl).length === 0,
  );
  const grids = new Map(
    look === undefined
      ? []
      : read.flatMap((own) => {
          const grid = look.reader.asGrid(own);
          return grid === undefined ? [] : [[own, grid] as const];
        }),
  );
  return {
    ruled: [...ruled, ...grids.values()],
    bands: banded.map((own) => own.box),
    banded: read.filter((own) => !grids.has(own)),
  };
}

/** Whether a row is in a table that is more than a header or a footer with lines. */
function isPartOf(row: Row, table: Box, page: Box): boolean {
  if (edgeAt(table[1], page) !== undefined && edgeAt(table[1], page) === edgeAt(table[3], page))
    return false;
  return row.flat().some((one) => isInk(one) && holds(table, one));
}

/** One line of a paragraph is enough to see whether it goes on. */
function slim(draft: Draft | undefined, at: 0 | -1): TextDraft | undefined {
  const line = draft?.kind === 'text' ? draft.lines.at(at) : undefined;
  return draft?.kind !== 'text' || line === undefined ? undefined : { ...draft, lines: [line] };
}

/** Letters over a picture of a page: fewer are a stamp or a title, and the page is in the picture. */
const BEHIND = 100;

/** A shadow or a photo that a drawing was made on: behind the text as well, or it would cover the drawing. */
function isUnderDrawing({ box, stands }: TurnedPicture, later: readonly TurnedPicture[]): boolean {
  if (stands !== undefined) return false;
  const [x, y] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
  return later.some(
    ({ box: [left, top, right, bottom], stands: own }) =>
      own === 'behind' && x > left && x < right && y > top && y < bottom,
  );
}

/** A picture behind the text of a page: its paper, or the scan that the text was read from. */
function isBehind(
  { box, stands }: TurnedPicture,
  { clusters, rows, box: page, parts, look }: UprightPage,
): boolean {
  if (stands !== undefined) return true;
  // A picture in a scan whose text nobody sees would be left out as its paper.
  if (parts.hasUnseenText !== true && look?.reader.isUnderLines(box, rows) === true) return true;
  const area = ([left, top, right, bottom]: Box) => (right - left) * (bottom - top);
  if (area(box) < area(page) * 0.5) return false;
  let count = 0;
  for (const one of clusters) if (isInk(one) && holds(box, one) && ++count >= BEHIND) return true;
  return false;
}

function notesOf({ parts, clusters }: UprightPage, drafts: readonly Draft[]): PageNote[] {
  const notes: PageNote[] = [];
  if (drafts.some((draft) => draft.kind === 'text' && draft.lines.some((line) => line.hasTabs)))
    notes.push('table-as-text');
  if (parts.hasFields) notes.push('form');
  if (!clusters.some(isInk) && parts.pictures.length > 0) notes.push('picture-only');
  const [none, own] = [/\uFFFD/, /[\uE000-\uF8FF]/].map(
    (signs) => clusters.filter(({ text }) => signs.test(text)).length,
  ) as [number, number];
  // A few signs of a font of its own are arrows and boxes to tick.
  if (none > 0 || own > clusters.length * 0.02) notes.push('unreadable');
  return notes;
}

/** What stands below each other in a column. */
type Flow = readonly (
  | {
      readonly draft: ObjectDraft;
      /** A table that no lines show: its rows are as wide as the text around it could be. */
      readonly isFree?: boolean;
    }
  | { readonly lines: Line[] }
)[];

/** By the places of the letters alone. */
function readPlaces(
  page: UprightPage,
  { ruled, banded }: Tables,
  clusters: readonly Cluster[],
  pictures: readonly TurnedPicture[],
  later: Later,
): () => Read {
  const { isRtl } = page;
  // A header or footer with lines around it has gone.
  const left = new Set(clusters);
  const isHere = (own: readonly Cluster[]) => own.some((one) => left.has(one));
  const here = (own: readonly Cluster[]) => own.filter((one) => left.has(one));
  const drawn = ruled
    .filter(({ cells }) => cells.some((cell) => isHere(cell.clusters)))
    .map((own) => ({
      ...own,
      cells: own.cells.map((cell) => ({ ...cell, clusters: here(cell.clusters) })),
    }));
  const bands = banded
    .filter((own) => isHere(own.clusters))
    .map((own) => ({
      ...own,
      clusters: here(own.clusters),
      rows: own.rows.map((cells) => cells.map(here)),
    }));
  const taken = new Set([
    ...drawn.flatMap(({ cells }) => cells.flatMap((cell) => cell.clusters)),
    ...bands.flatMap((own) => own.clusters),
  ]);
  const others = drawn.length === 0 ? [] : rowsOf(clusters.filter((one) => !taken.has(one)));
  const tables = drawn.map((own) => {
    const { table, taken: below } = withRowsBelow(own, others);
    for (const one of below) taken.add(one);
    return table;
  });
  const free = withDots(
    clusters.filter((one) => !taken.has(one)),
    page,
  );

  /** What stands among the rows as one: it ends columns that it crosses, and has its place in the order. */
  const objects = new Map<Cluster, () => Flow>();
  const standIn = ([left, top, right, bottom]: Box, make: () => Flow) => {
    const one: Cluster = {
      text: '\uFFFC',
      left,
      top,
      right,
      bottom,
      baseline: top,
      size: 0,
      letter: NOWHERE,
    };
    objects.set(one, make);
    return [[one]];
  };
  const inTables = new Set<TurnedPicture>();
  const rows: Row[] = [...rowsOf(free)];
  const heads = new Map<Cluster, GridTable>();
  for (const table of tables) {
    const inside = pictures.filter(({ box }) => {
      const [x, y] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
      const [left, top, right, bottom] = table.box;
      return x > left && x < right && y > top && y < bottom;
    });
    for (const one of inside) inTables.add(one);
    const make = ruledTable(
      table,
      isRtl,
      inside.map(({ own }) => own),
      later,
    );
    const own = standIn(table.box, () => [{ draft: make() }]);
    if (inside.length === 0) heads.set(own[0]?.[0] as Cluster, table);
    rows.push(own);
  }
  /** The lines of a column, and the tables that their words show. A form has places to fill in instead. */
  const flowOf = (own: readonly Row[], side: boolean): (() => Flow) => {
    const found = page.parts.hasFields ? [] : freeTables(own, side, page.rules);
    const parts: (() => Flow)[] = [];
    const text = (some: readonly Row[]) => {
      const isObject = (row: Row) => objects.has(row[0]?.[0] as Cluster);
      const lines = later.add([{ rows: some.filter((row) => !isObject(row)), isRtl: side }]);
      parts.push(() => {
        const read = lines()[0]?.values();
        return some.flatMap(
          (row) =>
            objects.get(row[0]?.[0] as Cluster)?.() ?? [{ lines: [read?.next().value as Line] }],
        );
      });
    };
    let at = 0;
    for (const { from, to, table } of found) {
      // Some have lines around the cells of their head alone.
      const head = from > at ? heads.get(own[from - 1]?.[0]?.[0] as Cluster) : undefined;
      const whole = head === undefined ? undefined : joinedToHead(head, table);
      text(own.slice(at, whole === undefined ? from : from - 1));
      const make = ruledTable(whole ?? table, isRtl, [], later);
      parts.push(() => [{ draft: make(), isFree: true }]);
      at = to;
    }
    text(own.slice(at));
    return () => parts.flatMap((part) => part());
  };
  for (const { box, rows: cells } of bands) {
    const read = cells.map((row) => {
      const inOrder = isRtl ? row.toReversed() : row;
      return inOrder.map((cell) => later.add([groupOf(cell, isRtl)]));
    });
    rows.push(
      standIn(box, () => [
        {
          lines: read.flatMap((row) => {
            const line = rowOf(
              row.map((cell) => cell().flat()),
              isRtl,
            );
            return line === undefined ? [] : [line];
          }),
        },
      ]),
    );
  }
  for (const picture of pictures)
    if (!inTables.has(picture))
      rows.push(
        standIn(picture.box, () => [
          { draft: { kind: 'object', block: pictureBlock(picture.own), box: picture.box } },
        ]),
      );
  rows.sort((a, b) => (a[0]?.[0]?.baseline ?? 0) - (b[0]?.[0]?.baseline ?? 0));

  const all = regionsOf(rows, isRtl);
  const { look } = page;
  const read = look === undefined ? all : look.reader.linedAgain(look.reader.withLastLines(all));
  const regions = read.map(({ count, columns }) => ({
    count,
    ...(look === undefined ? {} : { places: placesOf(count, columns, look.reader) }),
    columns: columns.map((own) => {
      const text = own.filter((row) => !objects.has(row[0]?.[0] as Cluster));
      return flowOf(own, isRtlText(text.flat(2), isRtl));
    }),
  }));
  return () => {
    const sections = regions.map(({ count, columns, places }) => ({
      columns: count,
      ...(places === undefined ? {} : { places }),
      drafts: joinedColumns(columns.map((column) => columnDrafts(column()))),
    }));
    setEdges(sections);
    return { source: 'places', sections };
  };
}
/** Of what stands in for a table or a picture nobody asks how it looks. */
const NOWHERE: Letter = {
  text: '',
  left: 0,
  right: 0,
  top: 0,
  bottom: 0,
  baseline: 0,
  size: 0,
  turn: 0,
  isFirst: true,
};

/** Tables part the text. A picture stands before the next paragraph, and parts none. */
function columnDrafts(flow: Flow): Draft[] {
  const out: Draft[] = [];
  let lines: Line[] = [];
  let pictures: { at: number; draft: ObjectDraft }[] = [];
  let above: Box | undefined;
  const end = (below?: Box) => {
    const wide = [above, below].filter((box) => box !== undefined);
    const parts = partsBelow(withTabs(lines)).map((part) =>
      paragraphsOf(part, edgesBeside(part, wide)),
    );
    let count = 0;
    for (const draft of parts.flat()) {
      for (const own of pictures.filter(({ at }) => at <= count)) out.push(own.draft);
      pictures = pictures.filter(({ at }) => at > count);
      out.push(draft);
      count += draft.lines.length;
    }
    out.push(...pictures.map(({ draft }) => draft));
    [lines, pictures] = [[], []];
  };
  for (const one of flow)
    if ('lines' in one) lines.push(...one.lines);
    else if (one.draft.block.kind === 'picture')
      pictures.push({ at: lines.length, draft: one.draft });
    else {
      const box = one.isFree === true ? one.draft.box : undefined;
      end(box);
      above = box;
      out.push(one.draft);
    }
  end();
  return out;
}

/** Where a column begins and ends whose lines stand above or below tables, if they begin where these do. */
function edgesBeside(lines: readonly Line[], tables: readonly Box[]): Edges {
  const [start, end] = edgesOf(lines);
  const [first] = lines;
  const ends = tables.flatMap((box) => {
    const [from, to] = first?.isRtl === true ? [-box[2], -box[0]] : [box[0], box[2]];
    return Math.abs(from - start) < (first?.size ?? 0) * 2 ? [to] : [];
  });
  return [start, Math.max(end, ...ends)];
}

/** Column after column, and one paragraph where the text goes on in the next. */
function joinedColumns(columns: readonly Draft[][]): Draft[] {
  const all: Draft[] = [];
  for (const column of columns) {
    const [before, first] = [all.at(-1), column[0]];
    if (before?.kind === 'text' && first?.kind === 'text' && goesOnIn(before, first)) {
      before.lines.push(...first.lines);
      before.isFull = first.isFull;
      all.push(...column.slice(1));
    } else all.push(...column);
  }
  return all;
}

/** In one column, a paragraph stands between the edges of all text of the page that does. */
function setEdges(sections: Read['sections']): void {
  const textIn = (some: Read['sections']) =>
    some.flatMap(({ drafts }) => drafts.filter((draft) => draft.kind === 'text'));
  const single = textIn(sections.filter(({ columns }) => columns === 1));
  for (const isRtl of [true, false]) {
    const own = single.filter(({ lines }) => lines[0]?.isRtl === isRtl);
    const page = edgesOf(own.flatMap(({ lines }) => lines));
    for (const draft of own) draft.edges = page;
  }
}

/** Gives a line the dot that is drawn before it. */
function withDots(clusters: readonly Cluster[], { dots, isRtl }: UprightPage): readonly Cluster[] {
  if (dots.length === 0) return clusters;
  const firsts = rowsOf(clusters).flatMap((row) =>
    row.flatMap((part) => {
      const [first] = isRtl ? part.slice(-1) : part;
      return first === undefined ? [] : [first];
    }),
  );
  const found = dots.flatMap((dot): Cluster[] => {
    const middle = (dot[1] + dot[3]) / 2;
    const beside = firsts.find(({ left, right, top, bottom, size }) => {
      const room = isRtl ? dot[0] - right : left - dot[2];
      return middle > top && middle < bottom && room > 0 && room < size * 3;
    });
    if (beside === undefined) return [];
    const [left, top, right, bottom] = dot;
    return [{ ...beside, text: '•', left, top, right, bottom }];
  });
  return [...clusters, ...found];
}

/** By the tags of the file. Undefined if it has none that hold every letter of the page. */
function readTags(
  page: UprightPage,
  clusters: readonly Cluster[],
  picturesHere: () => readonly TurnedPicture[],
):
  | {
      readonly artifacts: readonly Cluster[];
      readonly read: () => Read;
      readonly atEdge: () => { readonly line: Line; readonly why: 'header' | 'footer' }[];
      /** Turned text that stands in cells. */
      readonly turned: readonly Cluster[];
    }
  | undefined {
  const { tags, isRtl, box } = page;
  if (tags === undefined || !hasBlocks(tags)) return undefined;
  const isAtEdge = (own: Box) => edgeAt(own[1], box) !== undefined;
  const later = new Later();
  const tagged = fromTags(tags, clusters, isRtl, isAtEdge, gridsOf(page.rules), later, {
    turned: page.turned,
    rules: page.rules,
  });
  if (tagged.missing.some(({ text }) => /[\p{L}\p{N}]/u.test(text))) return undefined;
  const edge = later.add([groupOf(tagged.artifacts, isRtl)]);

  /** Tags do not tell how many columns there are. The places do. */
  const regions = regionsOf(
    rowsOf(clusters.filter((one) => !tagged.artifacts.includes(one))),
    isRtl,
  );
  const places = new Map<Letter, readonly [region: number, column: number]>();
  for (const [region, { columns }] of regions.entries())
    for (const [column, rows] of columns.entries())
      for (const one of rows.flat(2)) places.set(one.letter, [region, column]);

  const named = new Set<PlacedPicture>();
  const collect = (tag: Tag) => {
    for (const child of tag.children)
      if (isTag(child)) collect(child);
      else if ('picture' in child) named.add(child);
  };
  collect(tags);
  const isNamed = ({ own: one }: TurnedPicture) =>
    [...named].some(
      ({ picture, box: other }) =>
        picture === one.picture &&
        other.every((side, at) => Math.abs(side - (one.box[at] ?? 0)) < 1),
    );

  later.read();
  return {
    turned: tagged.turned,
    artifacts: tagged.artifacts,
    atEdge: () =>
      edge()
        .flat()
        .map((line) => ({ line, why: edgeAt(line.box[1], box) ?? 'header' })),
    read: () => {
      const pictures = picturesHere();
      const drafts = tagged
        .drafts()
        .filter(
          (draft) =>
            draft.kind === 'text' ||
            draft.block.kind !== 'picture' ||
            pictures.some(
              ({ own: one }) => one.picture === (draft.block as { picture: number }).picture,
            ),
        );
      for (const picture of pictures) if (!isNamed(picture)) insertByPlace(drafts, picture);
      const sections = sectionsOf(drafts, regions, places);
      const { look } = page;
      if (look === undefined) return { source: 'tags', sections };
      return {
        source: 'tags',
        sections: sections.map(({ region, ...section }) => {
          const own = regions[region];
          return own === undefined || own.count !== section.columns
            ? section
            : { ...section, places: placesOf(own.count, own.columns, look.reader) };
        }),
      };
    },
  };
}

function insertByPlace(drafts: Draft[], { own, box }: TurnedPicture): void {
  const boxIn = (draft: Draft) =>
    draft.kind === 'object' ? draft.box : around(draft.lines.map((line) => line.box));
  const at = drafts.findIndex((draft) => {
    const [left, top, right] = boxIn(draft);
    return top >= box[1] && left < box[2] && right > box[0];
  });
  const draft: ObjectDraft = { kind: 'object', block: pictureBlock(own), box };
  drafts.splice(at < 0 ? drafts.length : at, 0, draft);
}

/** Puts blocks in the regions of the page, unless the tags go through them in another order. */
function sectionsOf(
  drafts: readonly Draft[],
  regions: readonly Region[],
  places: ReadonlyMap<Letter, readonly [region: number, column: number]>,
): (Read['sections'][number] & { readonly region: number })[] {
  const placeOf = (line: Line | undefined) => {
    const one = line === undefined ? undefined : lettersIn(line).find(isInk);
    return one === undefined ? undefined : places.get(one.letter);
  };
  const found = drafts.map((draft) =>
    draft.kind === 'object' ? undefined : placeOf(draft.lines[0]),
  );
  const sections: { region: number; columns: number; drafts: Draft[] }[] = [];
  for (const [at, draft] of drafts.entries()) {
    const last = sections.at(-1);
    const region = found[at]?.[0] ?? last?.region ?? found.find((one) => one !== undefined)?.[0];
    if (last !== undefined && last.region === region) last.drafts.push(draft);
    else
      sections.push({
        region: region ?? 0,
        columns: regions[region ?? 0]?.count ?? 1,
        drafts: [draft],
      });
  }
  // The edges of a column are those of its lines. A paragraph can begin in one and end in the next.
  const texts = drafts.filter((draft) => draft.kind === 'text');
  const byColumn = new Map<string, Line[]>();
  const keyOf = (line: Line | undefined) =>
    `${placeOf(line)?.join(' ') ?? ''} ${String(line?.isRtl)}`;
  for (const line of texts.flatMap(({ lines }) => lines)) {
    const own = byColumn.get(keyOf(line));
    if (own === undefined) byColumn.set(keyOf(line), [line]);
    else own.push(line);
  }
  const edges = new Map([...byColumn].map(([key, lines]) => [key, edgesOf(lines)]));
  for (const draft of texts) {
    const own = edges.get(keyOf(draft.lines.at(-1)));
    draft.isFull = own !== undefined && isFullAtEnd({ ...draft, edges: own });
    const first = edges.get(keyOf(draft.lines[0]));
    if (first !== undefined) draft.edges = first;
  }
  const isInOrder = sections.every(
    ({ region }, at) => at === 0 || region > (sections[at - 1]?.region ?? 0),
  );
  if (isInOrder) {
    setEdges(sections);
    return sections;
  }
  const sizeOf = ({ columns }: Region) => columns.reduce((sum, own) => sum + own.length, 0);
  const widest = regions.toSorted((a, b) => sizeOf(b) - sizeOf(a))[0];
  return [
    {
      columns: widest?.count ?? 1,
      drafts,
      region: widest === undefined ? 0 : regions.indexOf(widest),
    },
  ];
}
