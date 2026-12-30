import type { Draft } from './drafts.ts';
import type { Read } from './page.ts';
import type { Box } from '../letter.ts';
import { columnsApart, partedAtTops } from './at-columns.ts';
import { around } from './parts.ts';
import { tablesApart } from './tables-apart.ts';

/** So many texts have to lie over the one before them, and such a share of all. */
const MANY = { count: 3, share: 0.15 };

/**
 * Tags can put words from all over a chart into one paragraph, or the end of one line into the next. In plain
 * text that is only odd. With the layout no place on a page is right for such a text, so the places of the
 * letters decide there, if they make a page whose texts stand below each other.
 */
export function orderlyRead(own: Read, readPlaces: (hasTables: boolean) => Read): Read {
  const tags = {
    ...own,
    sections: own.sections
      .map((one) => ({ ...one, drafts: withFootLast(one.drafts.flatMap(tablesApart)) }))
      .flatMap(withColumns),
  };
  const [over, texts, tables] = countIn(tags);
  if (over < MANY.count || over < texts * MANY.share) return tags;
  // Where the tags know of no table, a net of lines is that of a chart.
  const places = readPlaces(tables > 0);
  const [left, , tablesLeft] = countIn(places);
  return left < over / 2 && tablesLeft >= tables ? places : tags;
}

/** Some files name the foot of a page first. It stands below all others, and nothing else is wrong with them. */
function withFootLast(drafts: readonly Draft[]): readonly Draft[] {
  const places = drafts.map(placeOf);
  const [first] = places;
  const others = places.slice(1).filter((place) => place !== undefined);
  if (first === undefined || others.length < 2) return drafts;
  const isBelow = others.every(({ bottom }) => first.top > bottom - first.slack);
  return isBelow ? [...drafts.slice(1), ...drafts.slice(0, 1)] : drafts;
}

type Section = Read['sections'][number];
/** More columns than this are the parts of a chart, and so few texts make none. */
const COLUMNS = { most: 6, texts: 3 };

/**
 * Tags that go down the page several times, each time beside the last, are columns, also where their lines
 * leave no room all the way down, as in an index. A title above them and a note below are no part of them.
 */
function withColumns(section: Section): readonly Section[] {
  if (section.columns > 1) return [section];
  const pieces = section.drafts.flatMap((draft, at) =>
    partsOf(draft).flatMap((part) => {
      const place = placeOf(part);
      return place === undefined ? [] : [{ at, isTable: part.kind === 'object', ...place }];
    }),
  );
  const groups: (typeof pieces)[] = [];
  for (const [at, piece] of pieces.entries()) {
    const last = pieces[at - 1];
    if (last === undefined || last.bottom - piece.top > piece.slack) groups.push([piece]);
    else groups.at(-1)?.push(piece);
  }
  if (groups.length < 2 || groups.length > COLUMNS.most) return [section];
  const boxOf = ({ left, top, right, bottom }: (typeof pieces)[number]): Box => [
    left,
    top,
    right,
    bottom,
  ];
  const isRtl = (groups.at(-2)?.at(-1)?.left ?? 0) > (groups.at(-1)?.[0]?.left ?? 0);
  const found = columnsApart(pieces.map(boxOf), groups.length, isRtl);
  // Too few pieces to see it: then the last of each group says where its column is.
  const rough =
    found.length === groups.length ? found : groups.flatMap((own) => own.slice(-1).map(boxOf));
  const isWide = ({ left, right }: (typeof pieces)[number]) =>
    rough.filter((own) => Math.min(own[2], right) - Math.max(own[0], left) > WIDE).length > 1;
  const [first, last] = [groups[0] ?? [], groups.at(-1) ?? []];
  // What stands above the second column is no part of the first one.
  const isAbove = (piece: (typeof pieces)[number]) => {
    const own = rough.map(([from, , to]) => Math.min(to, piece.right) - Math.max(from, piece.left));
    return isWide(piece) || own.indexOf(Math.max(...own)) > 0;
  };
  const title = first.findLastIndex(isAbove) + 1;
  const wide = last.findIndex(isWide);
  const end = wide < 0 ? last.length : wide;
  groups[0] = first.slice(title);
  groups[groups.length - 1] = last.slice(0, end);
  // The heading below a line over the whole page can stand beside its end.
  if (groups[0].length === 0 && groups.length > 2) groups.shift();
  const isFew = (own: typeof pieces) =>
    own.length < COLUMNS.texts && !own.some(({ isTable }) => isTable);
  if (groups.some((own) => isFew(own) || own.some(isWide))) return [section];
  const places = groups.map((own) => around(own.map(boxOf)));
  const isBeside = places.every((place, at) => {
    const next = places[at + 1];
    return next === undefined || (isRtl ? next[2] < place[0] + 1 : next[0] > place[2] - 1);
  });
  if (!isBeside) return [section];
  const from = groups[0][0]?.at ?? 0;
  const to = last[end]?.at ?? section.drafts.length;
  return [
    { ...section, drafts: section.drafts.slice(0, from) },
    { ...section, columns: groups.length, places, drafts: section.drafts.slice(from, to) },
    { ...section, drafts: section.drafts.slice(to) },
  ].filter(({ drafts }) => drafts.length > 0);
}
/** In points: how far a text has to reach into two columns to stand over both. */
const WIDE = 12;

/** How many texts begin well above the end of the one before them in their column, all texts, and tables. */
function countIn({ sections }: Read): readonly [over: number, texts: number, tables: number] {
  let [over, texts, tables] = [0, 0, 0];
  for (const { drafts, places = [] } of sections) {
    const ends = new Map<number, number>();
    for (const draft of drafts.flatMap(partsOf)) {
      const place = placeOf(draft);
      if (place === undefined) continue;
      if (draft.kind === 'object') tables++;
      else texts++;
      const { left, top, right, bottom, slack } = place;
      const shared = places.map((own) => Math.min(own[2], right) - Math.max(own[0], left));
      const column = shared.indexOf(Math.max(...shared));
      const end = ends.get(column) ?? -Infinity;
      if (end - top > slack) over++;
      ends.set(column, Math.max(end, bottom));
    }
  }
  return [over, texts, tables];
}

/** A text whose lines go up again is written as several. */
function partsOf(draft: Draft): Draft[] {
  if (draft.kind === 'object') return [draft];
  return partedAtTops(draft.lines).map((lines) => ({ ...draft, lines }));
}

function placeOf(draft: Draft) {
  if (draft.kind === 'object') {
    if (draft.block.kind === 'picture') return undefined;
    const [left, top, right, bottom] = draft.box;
    return { left, top, right, bottom, slack: 6 };
  }
  const [first] = draft.lines;
  if (first === undefined) return undefined;
  const [left, , right] = around(draft.lines.map(({ box }) => box));
  const lines = draft.lines.map(({ baseline }) => baseline);
  return {
    ...{ left, right },
    top: Math.min(...lines) - first.size,
    bottom: Math.max(...lines),
    slack: first.size * 0.5,
  };
}
