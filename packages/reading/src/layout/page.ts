import type { LeftOut, PageBlocks, PageNote, PictureBlock, Section } from '../blocks.ts';
import { clustersOf, type Cluster } from '../clusters.ts';
import { bestCut, sidesOf } from '../columns.ts';
import type { Box, Letter } from '../letter.ts';
import type { Row } from '../lines.ts';
import { blockOf, directionOf, type LooseBlock } from './blocks.ts';
import type { Draft, Edges, ObjectDraft, TextDraft } from './drafts.ts';
import { freeTables, joinedToHead } from './free-tables.ts';
import { drawnAgain, furnitureOf, ruleOf, trueEdges, type PageFurniture } from './furniture.ts';
import { Ground } from './ground.ts';
import { clustersIn, gridsOf, outermost, tableIn, type GridTable } from './grids.ts';
import { Later } from './later.ts';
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
  type PlacedPicture,
  type Tag,
  type TagChild,
} from './parts.ts';
import { withLooks } from './looks.ts';
import { typed } from './runs.ts';
import { pictureBlock, ruledTable } from './tables.ts';
import { refined } from './refine.ts';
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
  readonly rules: readonly Box[];
  readonly dots: readonly Box[];
  readonly pictures: readonly TurnedPicture[];
  readonly tags: Tag | undefined;
  readonly box: Box;
  readonly isRtl: boolean;
  /** How the lines near the edges look, with their height, to find them on the next pages again. */
  readonly edgeLines: ReadonlySet<string>;
  /** Only with the layout. */
  readonly ground?: Ground;
}
/** Where a picture stands among the letters, and what it is on the page. */
export interface TurnedPicture {
  readonly own: PlacedPicture;
  readonly box: Box;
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

export function uprightPage(parts: PageParts): UprightPage {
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
  return {
    parts,
    clusters,
    rows,
    aside: [...turns].filter(([own]) => own !== turn).map(([, letters]) => clustersOf(letters)),
    rules: parts.rules.map((rule) => turned(rule, -turn)),
    dots: parts.dots.map((dot) => turned(dot, -turn)),
    pictures: parts.pictures.map((own) => ({ own, box: turned(own.box, -turn) })),
    tags: parts.tags === undefined ? undefined : turnedTag(parts.tags, -turn),
    box,
    isRtl: isRtlPage(clusters),
    edgeLines: new Set(
      rows.flatMap((row) => {
        const top = topOf(row);
        return edgeAt(top, box) === undefined ? [] : [edgeKey(row, top)];
      }),
    ),
    ...(parts.shapes === undefined ? {} : { ground: new Ground(parts.shapes) }),
  };
}

function turned(box: Box, degrees: number): Box {
  if (degrees === 0) return box;
  const angle = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const [left, top, right, bottom] = box;
  return around(
    [left, right].flatMap((x) =>
      [top, bottom].map((y): Box => {
        const [a, b] = [x * cos - y * sin, x * sin + y * cos];
        return [a, b, a, b];
      }),
    ),
  );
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
  return clusters.map((one, at) => {
    if (!isInk(one)) return one;
    for (let by = 1; by <= NEXT; by++)
      for (const other of [clusters[at - by], clusters[at + by]]) {
        if (other === undefined || !isInk(other) || one.size >= other.size * 0.8) continue;
        const gap = Math.max(other.left - one.right, one.left - other.right);
        const isBeside =
          gap < other.size * NEXT * 0.35 &&
          one.baseline > other.baseline - other.size * 0.7 &&
          one.baseline < other.baseline + other.size * 0.4;
        if (isBeside) return { ...one, baseline: other.baseline };
      }
    return one;
  });
}

const topOf = (row: Row) => Math.min(...row.flat().map(({ top }) => top));
function edgeAt(top: number, [, from, , to]: Box): 'header' | 'footer' | undefined {
  const share = (top - from) / (to - from);
  return share < EDGE ? 'header' : share > 1 - EDGE ? 'footer' : undefined;
}
/** Without its numbers, so that "Page 4" is like "Page 5". */
const edgeKey = (row: Row, top: number) =>
  `${String(Math.round(top / 4))} ${row
    .map(textIn)
    .join(' ')
    .replace(/\p{Nd}+/gu, '#')
    .trim()}`;

/** Text that stands side by side, or in one column. */
interface Region {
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

/**
 * Only with the layout: the last line of a text over the whole width can be so short that it seems to be the
 * first of a column. It stands above all lines of the other columns, right below the text and in line with it.
 */
function withLastLines(regions: readonly Region[]): Region[] {
  const out = [...regions];
  for (const [at, region] of out.entries()) {
    const above = out[at - 1];
    if (above?.count !== 1 || region.count < 2) continue;
    const boxIn = (row: Row | undefined) => {
      const letters = (row ?? []).flat().filter(isInk);
      return letters.length === 0 || letters[0] === undefined
        ? undefined
        : { box: around(letters.map(boxOf)), baseline: letters[0].baseline, size: letters[0].size };
    };
    const text = above.columns.flat();
    const [before, last] = [boxIn(text.at(-2)), boxIn(text.at(-1))];
    const firsts = region.columns.map((rows) => boxIn(rows[0])?.baseline ?? Infinity);
    const own = firsts.indexOf(Math.min(...firsts));
    const line = boxIn(region.columns[own]?.[0]);
    const next = Math.min(
      ...firsts.filter((_, nth) => nth !== own),
      boxIn(region.columns[own]?.[1])?.baseline ?? Infinity,
    );
    if (before === undefined || last === undefined || line === undefined) continue;
    const step = last.baseline - before.baseline;
    const isLast =
      line.size === last.size &&
      Math.abs(line.baseline - last.baseline - step) < 1 &&
      next - line.baseline > step * 1.3 &&
      (Math.abs(line.box[0] - last.box[0]) < 2 || Math.abs(line.box[2] - last.box[2]) < 2);
    if (!isLast) continue;
    out[at - 1] = { count: 1, columns: [[...text, ...(region.columns[own]?.slice(0, 1) ?? [])]] };
    out[at] = {
      ...region,
      columns: region.columns.map((rows, nth) => (nth === own ? rows.slice(1) : rows)),
    };
  }
  return out;
}

/** Where the columns of a region stand. Parts of one that stand below each other are one. */
function placesOf(count: number, columns: Region['columns']): Box[] {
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
  return boxes;
}

interface Read {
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
  const { parts, box, isRtl, ground } = page;
  const later = new Later();
  const tables = tablesOn(page);
  const free = parts.hasFields ? [] : freeTables(page.rows, isRtl).map(({ table }) => table);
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
      [top - 4, top, top + 4].some((at) => edgeLines.has(edgeKey(row, at))),
    ).length;
    return why !== undefined && times > 0 ? [{ row, why, times }] : [];
  });
  const again =
    ground === undefined
      ? undefined
      : drawnAgain(page, near, [
          ...tables.ruled.map((own) => own.box),
          ...free.map((own) => own.box),
          // Between two lines far apart there is more than a table: its text says how far that reaches.
          ...tables.banded.map((own) => around(own.clusters.map(boxOf))),
        ]);
  const isDrawn = (why: LeftOut['why']) =>
    [...(again?.pictures ?? []), ...(again?.lines ?? [])].some((one) => one.why === why);
  const sure = ground === undefined ? known : trueEdges(known, page, ({ times }) => times, isDrawn);
  // A page that has nothing else keeps it: then it is the text.
  const edge = sure.length < page.rows.length ? sure : [];
  const gone = new Set(edge.flatMap(({ row }) => row.flat()));
  const isGone = (one: Cluster) =>
    gone.has(one) ||
    (!isInk(one) && edge.some(({ row }) => row.flat()[0]?.baseline === one.baseline));
  const clusters = gone.size === 0 ? page.clusters : page.clusters.filter((one) => !isGone(one));
  const pictures = page.pictures.filter(
    (own) =>
      !isBehind(own.box, page) && again?.pictures.some((one) => one.own === own.own) !== true,
  );

  const atEdges = later.add(edge.map(({ row }) => ({ rows: [row], isRtl })));
  const aside = page.aside.map((own) => later.add([groupOf(own, isRtl)]));
  const tagged = readTags(page, clusters, pictures);
  const waiting = tagged?.read ?? readPlaces(page, tables, clusters, pictures, later);
  later.read();
  const { source, sections } = waiting();

  const text = (lines: readonly Line[]) => lines.map(textOfLine).join('\n');
  const leftOut = [
    ...edge.map(({ why }, at): LeftOut => ({ text: text(atEdges()[at] ?? []), why })),
    ...(tagged?.atEdge() ?? []).map(({ line, why }) => ({ text: textOfLine(line), why })),
    ...aside.map((lines): LeftOut => ({ text: text(lines().flat()), why: 'margin' })),
  ]
    .map((own) => ({ ...own, text: typed(own.text) }))
    // With the layout, headers and footers are kept as such.
    .filter((own) => own.text.trim() !== '' && (ground === undefined || own.why === 'margin'));
  const furniture = ground === undefined ? undefined : furnitureHere(ground);
  function furnitureHere(own: Ground): PageFurniture {
    own.use(
      (line) => again?.lines.some((one) => one.at === line.at && one.from === line.from) === true,
    );
    const made = (['header', 'footer'] as const).map((why) =>
      furnitureOf(
        why,
        [
          ...edge.flatMap((one, at) => (one.why === why ? (atEdges()[at] ?? []) : [])),
          ...(tagged?.atEdge() ?? []).flatMap((one) => (one.why === why ? [one.line] : [])),
        ],
        (again?.pictures ?? [])
          .filter((one) => one.why === why)
          .map((one): PictureBlock => pictureBlock(one.own)),
        (again?.lines ?? []).filter((one) => one.why === why).map(ruleOf),
        (area) => own.fillAt(area),
      ),
    );
    const [header, footer] = made;
    return {
      ...(header === undefined ? {} : { header }),
      ...(footer === undefined ? {} : { footer }),
    };
  }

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
        if (draft.kind === 'text' && ground !== undefined) return blocksOfColumns(draft);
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
      ground === undefined
        ? looseSections
        : withLooks(looseSections, ground, {
            page: box,
            direction: directionOf(isRtl),
            // The scan that a text was read from says the same again.
            behind:
              parts.hasUnseenText === true
                ? []
                : page.pictures.flatMap((own) =>
                    isBehind(own.box, page) ? [pictureBlock(own.own)] : [],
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

/** With the layout, a text that goes on in the next column is parted there, as at the end of a page. */
function blocksOfColumns(draft: TextDraft): LooseBlock[] {
  const parts: Line[][] = [];
  for (const [at, line] of draft.lines.entries()) {
    const last = draft.lines[at - 1];
    if (last === undefined || line.baseline < last.baseline - 1) parts.push([line]);
    else parts.at(-1)?.push(line);
  }
  return parts.flatMap((lines, at): LooseBlock[] => {
    const { kind, isFull, edges } = draft;
    const block = blockOf(
      at === 0
        ? { ...draft, lines }
        : { kind, isFull, lines, says: 'paragraph', ...(edges === undefined ? {} : { edges }) },
    );
    if (block === undefined) return [];
    return [at > 0 && block.kind === 'paragraph' ? { ...block, continues: true } : block];
  });
}

interface Tables {
  readonly ruled: readonly GridTable[];
  readonly banded: readonly Banded[];
  /** Between which lines there may be tables, also those that the words show better. */
  readonly bands: readonly Box[];
}
function tablesOn({ rules, clusters, isRtl, parts }: UprightPage): Tables {
  const ruled = outermost(
    gridsOf(rules).flatMap((grid) => {
      const table = tableIn(grid, clustersIn(grid.box, clusters));
      return table === undefined ? [] : [refined(table)];
    }),
  );
  const taken = new Set(ruled.flatMap(({ cells }) => cells.flatMap((cell) => cell.clusters)));
  const banded = bandedTables(
    rules,
    clusters.filter((one) => !taken.has(one)),
  );
  return {
    ruled,
    bands: banded.map((own) => own.box),
    banded: banded.filter(
      // Lines can part a page and not a table. Where the words show one, they say more.
      ({ clusters: own }) => parts.hasFields || freeTables(rowsOf(own), isRtl).length === 0,
    ),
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

/** A picture behind the text of a page: its paper, or the scan that the text was read from. */
function isBehind(box: Box, { clusters, box: page }: UprightPage): boolean {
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
  const tables = ruled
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
    ...tables.flatMap(({ cells }) => cells.flatMap((cell) => cell.clusters)),
    ...bands.flatMap((own) => own.clusters),
  ]);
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
    const found = page.parts.hasFields ? [] : freeTables(own, side);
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
  const regions = (page.ground === undefined ? all : withLastLines(all)).map(
    ({ count, columns }) => ({
      count,
      ...(page.ground === undefined ? {} : { places: placesOf(count, columns) }),
      columns: columns.map((own) => {
        const text = own.filter((row) => !objects.has(row[0]?.[0] as Cluster));
        return flowOf(own, isRtlText(text.flat(2), isRtl));
      }),
    }),
  );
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
  pictures: readonly TurnedPicture[],
):
  | {
      readonly read: () => Read;
      readonly atEdge: () => { readonly line: Line; readonly why: 'header' | 'footer' }[];
    }
  | undefined {
  const { tags, isRtl, box } = page;
  if (tags === undefined || !hasBlocks(tags)) return undefined;
  const isAtEdge = (own: Box) => edgeAt(own[1], box) !== undefined;
  const later = new Later();
  const tagged = fromTags(tags, clusters, isRtl, isAtEdge, gridsOf(page.rules), later);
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
    atEdge: () =>
      edge()
        .flat()
        .map((line) => ({ line, why: edgeAt(line.box[1], box) ?? 'header' })),
    read: () => {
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
      if (page.ground === undefined) return { source: 'tags', sections };
      return {
        source: 'tags',
        sections: sections.map(({ region, ...section }) => {
          const own = regions[region];
          return own === undefined || own.count !== section.columns
            ? section
            : { ...section, places: placesOf(own.count, own.columns) };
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
