import type { Cluster } from '../clusters.ts';
import type { Box } from '../letter.ts';
import type { Draft, TextDraft } from './drafts.ts';
import { turnedIn, type Grid, type Turned } from './grids.ts';
import { labelOf, signOf, withItsSign } from './labels.ts';
import type { Later } from './later.ts';
import {
  firstWord,
  isInk,
  isRtlText,
  lettersIn,
  lineOf,
  textIn,
  type Line,
  type RowGroup,
  withRaised,
} from './lines.ts';
import { around, boxOf, holds, isPicture, isTag, type Tag, type TagChild } from './parts.ts';
import { withWholeLines } from './shared-lines.ts';
import { isPlacedText } from './runs.ts';
import { rowOf } from './text-tables.ts';
import { hasText, pictureBlock, taggedTable, turnedGroups, type TaggedCell } from './tables.ts';
import { rowsOf } from './spaces.ts';

const HEADING = /^(?:H([1-6])?|Title)$/;
const SAYS = /^(?:P|Note|FENote|Caption|BlockQuote|TOCI|Code|Formula|Lbl|LBody|Index|BibEntry)$/;
const BLOCK = /^(?:P|H\d?|Title|L|LI|Table|Caption|Note)$/;
const PARAGRAPH = /^(?:P|H\d?|Title)$/;
/** Tags for a part of a line. */
const INLINE = /^(?:Span|Link|Reference|Quote|Em|Strong|NonStruct|Annot|Ruby|Warichu)$/;

export const hasBlocks = (child: TagChild): boolean =>
  isTag(child) && (BLOCK.test(child.name) || child.children.some(hasBlocks));

/** Letters by their height, since a page has thousands and a tag asks for a few. */
class Finder {
  readonly #free = new Map<number, Set<Cluster>>();

  constructor(clusters: readonly Cluster[]) {
    for (const one of clusters) {
      const key = Math.floor((one.top + one.bottom) / 2);
      const same = this.#free.get(key);
      if (same === undefined) this.#free.set(key, new Set([one]));
      else same.add(one);
    }
  }

  take(box: Box): Cluster[] {
    const own: Cluster[] = [];
    for (let key = Math.floor(box[1]) - 1; key <= Math.ceil(box[3]) + 1; key++) {
      const here = this.#free.get(key);
      for (const one of here ?? [])
        if (holds(box, one, 0.05)) {
          own.push(one);
          here?.delete(one);
        }
    }
    return own;
  }

  rest = (): Cluster[] => [...this.#free.values()].flatMap((all) => [...all]);
}

/** What stands on the page besides the letters that the tags hold. */
interface Drawn {
  readonly turned?: Turned;
  readonly rules?: readonly Box[];
}

/** How far turned text may stand from the level text of its cell, in the size of that. */
const BESIDE = 3;

export interface Tagged {
  /** Call it when the lines have been read. */
  readonly drafts: () => Draft[];
  /** What the tags call no part of the text, or do not name, at the edge of the page. */
  readonly artifacts: readonly Cluster[];
  /** Letters that stand in no tag. */
  readonly missing: readonly Cluster[];
  /** Turned text that stands in the cells of tables. */
  readonly turned: readonly Cluster[];
}

/** The blocks that the tags name. Letters are found by their places, since the tags come without them. */
export function fromTags(
  named: Tag,
  clusters: readonly Cluster[],
  isRtlPage: boolean,
  isAtEdge: (box: Box) => boolean,
  grids: readonly Grid[],
  later: Later,
  { turned = new Map(), rules = [] }: Drawn = {},
): Tagged {
  const tags = withWholeLines(named, (tag) => SAYS.test(tag.name) && !tag.children.some(hasBlocks));
  const finder = new Finder(clusters);
  const drafts: (() => Draft[])[] = [];
  const artifacts: Cluster[] = [];
  const besides = new Map(turned);

  /** Pieces of one line become one group. Tags stand in the order of reading, so a higher line is new. */
  const take = (boxes: readonly Box[]): Cluster[][] => {
    const rows: { box: Box; clusters: Cluster[] }[] = [];
    for (const box of boxes) {
      const own = finder.take(box);
      const last = rows.at(-1);
      const shared =
        last === undefined ? 0 : Math.min(last.box[3], box[3]) - Math.max(last.box[1], box[1]);
      // A raised number is lower than its line, and can come before the rest of it.
      const isNumber = last?.clusters.every(({ text }) => /^[\p{Nd}\s,،]+$/u.test(text)) === true;
      const height = Math.min(heightOf(box), isNumber ? heightOf(last.box) : Infinity);
      if (last !== undefined && shared > height * 0.6) {
        last.clusters.push(...own);
        last.box = around([last.box, box]);
      } else if (last !== undefined && shared > 0) {
        const [first, next] = byBaseline([...last.clusters, ...own]);
        const areTwo = next.some(isInk);
        if (areTwo) last.clusters = first;
        rows.push({ box, clusters: areTwo ? next : own });
      } else rows.push({ box, clusters: own });
    }
    return rows.map((row) => row.clusters).filter((row) => row.some(isInk));
  };
  /** Every group is one line, unless its letters stand at several heights. */
  const linesLater = (groups: readonly (readonly Cluster[])[]): (() => Line[]) => {
    const isRtl = isRtlText(groups.flat(), isRtlPage);
    const lines = later.add(
      groups.map((group): RowGroup => ({ rows: rowsOf(withRaised(group)), isRtl })),
    );
    return () =>
      lines().flatMap((own) =>
        // In a font with high letters the box of a line reaches over the next one.
        Array.from(onOneLine(own), (parts) =>
          parts.length === 1 && parts[0] !== undefined
            ? parts[0]
            : lineOf(
                parts.flatMap(({ cells }) => cells),
                isRtl,
              ),
        ),
      );
  };
  const say = (boxes: readonly Box[], make: (lines: Line[]) => Partial<TextDraft>) => {
    const groups = take(boxes);
    if (groups.length === 0) return;
    const lines = linesLater(groups);
    drafts.push(() => {
      const own = lines();
      return hasText(own) ? [{ kind: 'text', isFull: false, lines: own, ...make(own) }] : [];
    });
  };
  const show = (tag: Tag) => {
    for (const child of tag.children)
      if (isTag(child)) show(child);
      else if (isPicture(child))
        drafts.push(() => [{ kind: 'object', block: pictureBlock(child), box: child.box }]);
  };

  const visit = (tag: Tag, depth: number): void => {
    // Some files put a whole page in one heading.
    const heading = tag.children.some(hasBlocks) ? null : HEADING.exec(tag.name);
    if (heading !== null) {
      say(boxesIn(tag), () => ({ says: 'heading', level: Number(heading[1] ?? 1) }));
      show(tag);
    } else if (tag.name === 'Artifact') {
      for (const box of boxesIn(tag)) if (isAtEdge(box)) artifacts.push(...finder.take(box));
    } else if (tag.name === 'Table') table(tag, depth);
    else if (tag.name === 'LI') item(tag, depth);
    else if (SAYS.test(tag.name) && !tag.children.some(hasBlocks)) {
      say(boxesIn(tag), labelled);
      show(tag);
    } else {
      let loose: Box[] = [];
      const end = () => {
        say(loose, () => ({}));
        loose = [];
      };
      for (const child of tag.children) {
        if (isPicture(child)) {
          end();
          drafts.push(() => [{ kind: 'object', block: pictureBlock(child), box: child.box }]);
        } else if (!isTag(child)) {
          if (tag === tags && isAtEdge(child)) artifacts.push(...finder.take(child));
          else loose.push(child);
        } else if (INLINE.test(child.name) && !child.children.some(hasBlocks)) {
          loose.push(...boxesIn(child));
          show(child);
        } else {
          end();
          visit(child, depth);
        }
      }
      end();
    }
  };
  const item = (tag: Tag, depth: number) => {
    // An item can hold a list of its own, which follows it, or more than one paragraph.
    const inner: Tag[] = [];
    let paragraphs = 0;
    const own = (from: Tag): Box[] =>
      from.children.flatMap((child) => {
        if (isPicture(child)) return [];
        if (!isTag(child)) return [child];
        if (child.name === 'Lbl') return boxesIn(child);
        const isNext = PARAGRAPH.test(child.name) && ++paragraphs > 1;
        if (child.name !== 'L' && child.name !== 'Table' && !isNext) return own(child);
        inner.push(child);
        return [];
      });
    const label = tag.children.find((child) => isTag(child) && child.name === 'Lbl');
    const places = label !== undefined && isTag(label) ? boxesIn(label) : [];
    say(own(tag), (lines) => {
      const first = lines[0];
      const said: Partial<TextDraft> = { says: 'item', depth };
      if (first === undefined) return said;
      // The label is what its tag holds, if the line begins with that.
      const letters = lettersIn(first);
      const end = letters.findIndex(
        (one) => isInk(one) && !places.some((box) => holds(box, one, 0.05)),
      );
      const named = letters.slice(0, Math.max(end, 0));
      if (places.length > 0 && named.some(isInk))
        return {
          ...said,
          label: textIn(named).trim(),
          leave: named.filter(isInk).length,
        };
      const whole = withItsSign(lines);
      const known = labelled(whole ?? lines);
      const joined = whole === undefined ? {} : { lines: whole };
      if (known.label !== undefined) return { ...said, ...known, ...joined };
      const sign = signOf(whole?.[0] ?? first);
      if (sign !== undefined) return { ...said, ...joined, label: sign, leave: 1 };
      return { ...said, label: '•', leave: 0 };
    });
    show({
      ...tag,
      children: tag.children.filter((child) => !isTag(child) || !inner.includes(child)),
    });
    for (const child of inner) visit(child, child.name === 'L' ? depth + 1 : depth);
  };
  /** Some tags put the number of the page, at its far edge, into the last cell of a table. */
  const standsBeside = (inside: readonly Cluster[], level: readonly Cluster[]) => {
    const places = inside.filter(isInk).map((one) => turned.get(one) ?? boxOf(one));
    if (places.length === 0 || level.length === 0) return true;
    const [own, text] = [around(places), around(level.map(boxOf))];
    const room = Math.max(...level.map(({ size }) => size)) * BESIDE;
    const apart = (from: 0 | 1, to: 2 | 3) => Math.max(own[from] - text[to], text[from] - own[to]);
    return apart(0, 2) <= room && apart(1, 3) <= room;
  };
  const table = (tag: Tag, depth: number) => {
    const rowsIn = (from: Tag): Tag[] =>
      from.children.flatMap((child) =>
        !isTag(child) ? [] : child.name === 'TR' ? [child] : rowsIn(child),
      );
    const rows = rowsIn(tag);
    const others = tag.children.filter(
      (child) => isTag(child) && rowsIn({ name: '', children: [child] }).length === 0,
    );
    // A caption, or cells without rows.
    for (const child of rows.length === 0 ? tag.children : others)
      if (isTag(child)) visit(child, depth);
      else if (!isPicture(child)) say([child], () => ({}));
    if (rows.length === 0) return;
    const cells = rows.map((row) =>
      row.children.filter(isTag).map((cell) => {
        const groups = take(boxesIn(cell));
        const level = groups.flat().filter(isInk);
        const own = boxesIn(cell).flatMap((box) => {
          const inside = turnedIn(box, besides);
          if (!standsBeside(inside, level)) return [];
          for (const one of inside) besides.delete(one);
          return inside;
        });
        return {
          cell,
          lines: linesLater(groups),
          letters: groups.flat(),
          turned: later.add(turnedGroups(own, isRtlPage)),
          places: own.filter(isInk).map((one) => turned.get(one) ?? boxOf(one)),
        };
      }),
    );
    drafts.push(() => {
      const read = cells.map((row) =>
        row.map(({ cell, lines, letters, turned: aside, places }): TaggedCell => ({
          lines: lines(),
          turned: aside(),
          box: letters.length === 0 ? undefined : around(letters.filter(isInk).map(boxOf)),
          place:
            letters.length + places.length === 0
              ? undefined
              : around([...letters.filter(isInk).map(boxOf), ...places]),
          columnSpan: cell.columnSpan ?? 1,
          rowSpan: cell.rowSpan ?? 1,
          isHead: cell.name === 'TH',
        })),
      );
      const boxes = read.flat().flatMap(({ box }) => (box === undefined ? [] : [box]));
      if (boxes.length === 0) return [];
      const block = taggedTable(fromTheTop(read), isRtlPage, grids, rules);
      if (block !== undefined) return [{ kind: 'object', block, box: around(boxes) }];
      return read.flatMap((row): Draft[] => {
        const line = rowOf(
          row.map((cell) => [...cell.lines, ...(cell.turned ?? []).flat()]),
          isRtlPage,
        );
        return line === undefined ? [] : [{ kind: 'text', isFull: false, lines: [line] }];
      });
    });
    show(tag);
  };

  visit(tags, 0);
  return {
    drafts: () => drafts.flatMap((make) => make()),
    artifacts,
    missing: finder.rest(),
    turned: [...turned.keys()].filter((one) => !besides.has(one)),
  };
}

/**
 * With the layout, rows stand as the page has them, one below the other. Some tags name a row before the ones
 * above it, and all of those would stand below it.
 */
function fromTheTop(rows: readonly (readonly TaggedCell[])[]): readonly (readonly TaggedCell[])[] {
  const cells = rows.flat();
  if (cells.some(({ rowSpan }) => rowSpan > 1)) return rows;
  if (!isPlacedText(cells.flatMap(({ lines }) => lines))) return rows;
  const boxes = rows.map((row) => row.flatMap(({ box }) => (box === undefined ? [] : [box])));
  // An empty row stays with the one before it.
  let last: Box = [0, -Infinity, 0, -Infinity];
  const placed = rows.map((row, at) => {
    const own = boxes[at] ?? [];
    if (own.length > 0) last = around(own);
    return { row, box: last };
  });
  const isInOrder = (own: readonly { readonly box: Box }[]) =>
    own.every(({ box }, at) => (own[at + 1]?.box[3] ?? Infinity) > box[1]);
  const off = placed.findIndex(({ box }, at) => (placed[at + 1]?.box[3] ?? Infinity) <= box[1]);
  // Only one of them: a table that goes down the page again, beside itself, is in the order of reading.
  if (off < 0 || !isInOrder(placed.toSpliced(off, 1))) return rows;
  return placed.toSorted((one, other) => one.box[1] - other.box[1]).map(({ row }) => row);
}

/** Of two lines of letters as large as each other: so far apart they are two, as a share of that size. */
const NEXT_LINE = 0.9;

/** The pieces of each line. A raised sign has a height of its own, and is smaller than its line. */
function onOneLine(rows: readonly Line[]): Line[][] {
  const out: Line[][] = [];
  for (const row of rows) {
    const last = out.at(-1)?.at(-1);
    const isNext =
      last !== undefined &&
      Math.min(last.size, row.size) > Math.max(last.size, row.size) * 0.9 &&
      Math.abs(row.baseline - last.baseline) > row.size * NEXT_LINE;
    if (last === undefined || isNext) out.push([row]);
    else out.at(-1)?.push(row);
  }
  return out;
}

/** The first line of these letters, and what stands below it: the boxes of two lines can share letters. */
function byBaseline(letters: readonly Cluster[]): [Cluster[], Cluster[]] {
  const size = Math.max(...letters.filter(isInk).map((one) => one.size));
  const main = letters.filter((one) => isInk(one) && one.size > size * 0.9);
  const first = Math.min(...main.map(({ baseline }) => baseline));
  const isBelow = ({ baseline }: Cluster) => baseline > first + size * NEXT_LINE * 0.7;
  return [letters.filter((one) => !isBelow(one)), letters.filter(isBelow)];
}

const heightOf = ([, top, , bottom]: Box): number => bottom - top;

const boxesIn = (tag: Tag): Box[] =>
  tag.children.flatMap((child) =>
    isTag(child) ? boxesIn(child) : isPicture(child) ? [] : [child],
  );

function labelled(lines: readonly Line[]): Partial<TextDraft> {
  const [first] = lines;
  const label = first === undefined ? undefined : labelOf(first);
  return first === undefined || label === undefined
    ? {}
    : { label, leave: firstWord(first).length };
}
