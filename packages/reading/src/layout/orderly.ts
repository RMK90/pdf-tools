import type { Draft } from './drafts.ts';
import type { Read } from './page.ts';
import { partedAtTops } from './at-columns.ts';
import { around } from './parts.ts';

/** So many texts have to lie over the one before them, and such a share of all. */
const MANY = { count: 3, share: 0.15 };

/**
 * Tags can put words from all over a chart into one paragraph, or the end of one line into the next. In plain
 * text that is only odd. With the layout no place on a page is right for such a text, so the places of the
 * letters decide there, if they make a page whose texts stand below each other.
 */
export function orderlyRead(tags: Read, readPlaces: (hasTables: boolean) => Read): Read {
  const [over, texts, tables] = countIn(tags);
  if (over < MANY.count || over < texts * MANY.share) return tags;
  // Where the tags know of no table, a net of lines is that of a chart.
  const places = readPlaces(tables > 0);
  const [left, , tablesLeft] = countIn(places);
  return left < over / 2 && tablesLeft >= tables ? places : tags;
}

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
