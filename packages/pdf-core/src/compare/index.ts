import { readPages, type Letter, type PageText } from '@pdf-tools/reading';
import type * as mupdf from 'mupdf';
import type { Comparison, Difference, OnProgress, PagePair, ShareBox } from '../engine.ts';
import { lettersOf } from '../text/letters.ts';
import { matches, type Match } from './myers.ts';
import { pairPages, type Pair } from './pair-pages.ts';
import { differentAreas, withLooks } from './pictures.ts';

/** Two versions of a document, by their words and by how they look (docs/tools/compare.md). */

interface Word {
  readonly text: string;
  /** What is compared: without what only programs see. */
  readonly key: string;
  readonly startsLine: boolean;
  readonly box: ShareBox;
}

/** Listed at most. More would fill the memory of a phone, and nobody steps through them. */
const MOST_LISTED = 1000;
/** Pages that share fewer of their words were written anew. */
const LEAST_SHARED = 0.2;
/** Too few words to say that of a page. */
const FEW_WORDS = 20;
/** Text of a difference, in characters. The marks on the page show all of it. */
const MOST_SHOWN = 200;
/** Reading the text is this share of the work. Drawing the pages is most of it. */
const SHARE_OF_READING = 0.3;

export function comparePdfs(
  mu: typeof mupdf,
  documents: readonly [mupdf.Document, mupdf.Document],
  onProgress?: OnProgress,
): Comparison {
  const counts = documents.map((one) => one.countPages());
  const all = counts.reduce((sum, count) => sum + count, 0);
  let read = 0;
  const words = documents.map((document) =>
    wordsOf(document, () => onProgress?.((++read / all) * SHARE_OF_READING)),
  ) as [Word[][], Word[][]];
  const [before, after] = words;
  const keys = (pages: readonly (readonly Word[])[]) =>
    pages.map((page) => page.map(({ key }) => key));
  const pairs = pairPages(keys(before), keys(after));

  const changes = pairs.map((pair) => changesOf(pair, words));
  joinAcrossPages(changes);
  const compared = pairs.map((pages, at): PagePair => {
    const found = changes[at];
    const differences =
      found === undefined ? alone(pages) : differencesOf(mu, documents, pages, found);
    onProgress?.(SHARE_OF_READING + ((at + 1) / pairs.length) * (1 - SHARE_OF_READING));
    return { pages, differences };
  });

  const total = compared.reduce((sum, { differences }) => sum + differences.length, 0);
  const isPictureOnly = (page: readonly Word[] | undefined) => page?.length === 0;
  const textless = [before, after].map((pages) =>
    pages.flatMap((page, at) => (isPictureOnly(page) ? [at] : [])),
  ) as [number[], number[]];
  return { pairs: listed(compared), total, textless };
}

/** Pairs with something to see, or the first one to show that there is nothing. */
function listed(pairs: readonly PagePair[]): PagePair[] {
  const kept: PagePair[] = [];
  let room = MOST_LISTED;
  for (const { pages, differences } of pairs) {
    if (differences.length === 0 || room === 0) continue;
    kept.push({ pages, differences: differences.slice(0, room) });
    room -= Math.min(room, differences.length);
  }
  return kept.length > 0 ? kept : pairs.slice(0, 1);
}

function wordsOf(document: mupdf.Document, onPage: () => void): Word[][] {
  const sizes: (readonly [number, number])[] = [];
  function* letters(): Generator<Letter[]> {
    for (let at = 0; at < document.countPages(); at++) {
      const page = document.loadPage(at);
      try {
        const [x0, y0, x1, y1] = page.getBounds();
        sizes.push([x1 - x0, y1 - y0]);
        yield lettersOf(page);
      } finally {
        page.destroy();
      }
      onPage();
    }
  }
  return readPages(letters()).map((page, at) => flat(page, sizes[at] ?? [1, 1]));
}

const flat = ({ lines }: PageText, [width, height]: readonly [number, number]): Word[] =>
  lines.flatMap(({ cells }) =>
    cells.flat().flatMap(({ text, box }, at) => {
      const key = text.normalize('NFKC').replace(UNSEEN, '');
      if (key === '') return [];
      const [x0, y0, x1, y1] = box;
      const share = {
        x: x0 / width,
        y: y0 / height,
        width: (x1 - x0) / width,
        height: (y1 - y0) / height,
      };
      return [{ text, key, startsLine: at === 0, box: share }];
    }),
  );

/** The sign that only stretches Arabic words, soft hyphens, and marks for the direction. */
const UNSEEN = /[\u0640\u00AD\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;

interface Change {
  readonly isAtStart: boolean;
  readonly isAtEnd: boolean;
  readonly before: readonly Word[];
  readonly after: readonly Word[];
}

interface PageChanges {
  readonly changes: Change[];
  /** How many words there are before and after. */
  readonly sizes: readonly [number, number];
  readonly shared: readonly (readonly [Word, Word])[];
  /** Words that only went to another page. */
  readonly moved: Word[];
}

/** Nothing for a page that is alone. */
function changesOf(
  [a, b]: Pair,
  [before, after]: readonly [Word[][], Word[][]],
): PageChanges | undefined {
  if (a === undefined || b === undefined) return undefined;
  const [old, now] = [before[a] ?? [], after[b] ?? []];
  const same = atLineStarts(
    matches(
      old.map(({ key }) => key),
      now.map(({ key }) => key),
    ),
    old,
    now,
  );
  const changes: Change[] = [];
  const shared: (readonly [Word, Word])[] = [];
  let [atOld, atNow] = [0, 0];
  for (const [nextOld, nextNow] of [...same, [old.length, now.length] as const]) {
    if (nextOld > atOld || nextNow > atNow)
      changes.push({
        before: old.slice(atOld, nextOld),
        after: now.slice(atNow, nextNow),
        isAtStart: atOld === 0 && atNow === 0,
        isAtEnd: nextOld === old.length && nextNow === now.length,
      });
    const [one, other] = [old[nextOld], now[nextNow]];
    if (one !== undefined && other !== undefined) shared.push([one, other]);
    [atOld, atNow] = [nextOld + 1, nextNow + 1];
  }
  return { changes, sizes: [old.length, now.length], shared, moved: [] };
}

/**
 * Between lines that begin or end alike, words put in or taken out can be cut in several ways: "2 each
 * month. The rent is" is the same change as "The rent is 2 each month.". Takes the one that is a line.
 */
function atLineStarts(
  same: readonly Match[],
  old: readonly Word[],
  now: readonly Word[],
): readonly Match[] {
  const moved = [...same];
  for (let next = 1; next <= moved.length; next++) {
    const [nextOld, nextNow] = moved[next] ?? [old.length, now.length];
    const [lastOld, lastNow] = moved[next - 1] ?? [-1, -1];
    const [gone, added] = [nextOld - lastOld - 1, nextNow - lastNow - 1];
    if (gone > 0 === added > 0) continue;
    const [side, words, length] =
      added > 0 ? ([1, now, added] as const) : ([0, old, gone] as const);
    const startAt = (back: number) => (moved[next - 1]?.[side] ?? 0) + 1 - back;
    let back = 0;
    while (words[startAt(back)]?.startsLine !== true) {
      const [own, other] = [startAt(back) - 1, startAt(back) + length - 1];
      // Only words in one run with the change can change sides.
      const isRun = moved[next - 1 - back]?.[side] === own;
      if (!isRun || words[own]?.key !== words[other]?.key) {
        back = 0;
        break;
      }
      back++;
    }
    for (let at = next - back; at < next; at++) {
      const [one, other] = moved[at] ?? [0, 0];
      moved[at] = side === 1 ? [one, other + length] : [one + length, other];
    }
  }
  return moved;
}

/** Lines that a longer or shorter text pushed over the edge of a page are the same text. */
function joinAcrossPages(pages: readonly (PageChanges | undefined)[]): void {
  const keyOf = (words: readonly Word[]) => words.map(({ key }) => key).join(' ');
  for (const [at, page] of pages.entries()) {
    const next = pages[at + 1];
    if (page === undefined || next === undefined) continue;
    const [last, first] = [page.changes.at(-1), next.changes[0]];
    if (last?.isAtEnd !== true || first?.isAtStart !== true) continue;
    const isPushedOn = last.after.length === 0 && first.before.length === 0;
    const isPulledBack = last.before.length === 0 && first.after.length === 0;
    const isSame =
      (isPushedOn && keyOf(last.before) === keyOf(first.after)) ||
      (isPulledBack && keyOf(last.after) === keyOf(first.before));
    if (!isSame) continue;
    page.changes.pop();
    next.changes.shift();
    // Still known to look different.
    page.moved.push(...last.before, ...last.after);
    next.moved.push(...first.before, ...first.after);
  }
}

const alone = ([before]: Pair): Difference[] => [
  {
    kind: before === undefined ? 'page-added' : 'page-removed',
    before: '',
    after: '',
    boxes: [[], []],
  },
];

function differencesOf(
  mu: typeof mupdf,
  documents: readonly [mupdf.Document, mupdf.Document],
  [a = 0, b = 0]: Pair,
  { changes, sizes: [old, now], shared, moved }: PageChanges,
): Difference[] {
  const nothing = { before: '', after: '', boxes: [[], []] } as const;
  const isAnew =
    changes.length > 0 && old + now > FEW_WORDS && (2 * shared.length) / (old + now) < LEAST_SHARED;
  if (isAnew) return [{ kind: 'page', ...nothing }];
  const texts = changes.map(({ before, after }): Difference => ({
    kind: 'text',
    before: shown(before),
    after: shown(after),
    boxes: [boxesOf(before), boxesOf(after)],
  }));
  const pages = [documents[0].loadPage(a), documents[1].loadPage(b)] as const;
  try {
    return withLooks(mu, pages, (one, other) => {
      if (Math.abs(one.width - other.width) > 1 || Math.abs(one.height - other.height) > 1)
        return [...texts, { kind: 'size', ...nothing }];
      // Words that changed or moved look different, which says nothing new.
      const known = [
        ...changes.flatMap(({ before, after }) => [...before, ...after]),
        ...moved,
        ...shared.filter(([was, is]) => isMoved(was.box, is.box, one)).flat(),
      ].map(({ box }) => box);
      const areas = differentAreas(one, other, known);
      return [
        ...texts,
        ...areas.map(
          (area) => ({ kind: 'picture', before: '', after: '', boxes: [[area], [area]] }) as const,
        ),
      ];
    });
  } finally {
    for (const page of pages) page.destroy();
  }
}

/** By more than half a pixel. */
const isMoved = (
  was: ShareBox,
  is: ShareBox,
  { width, height }: { width: number; height: number },
) => Math.abs(was.x - is.x) * width > 0.5 || Math.abs(was.y - is.y) * height > 0.5;

function shown(words: readonly Word[]): string {
  const text = words.map((word) => word.text).join(' ');
  return text.length > MOST_SHOWN ? `${text.slice(0, MOST_SHOWN)}…` : text;
}

/** Words side by side get one mark together. */
function boxesOf(words: readonly Word[]): ShareBox[] {
  const boxes: ShareBox[] = [];
  for (const { box } of words) {
    const last = boxes.at(-1);
    if (last === undefined || !isBeside(last, box)) {
      boxes.push(box);
      continue;
    }
    const [x, y] = [Math.min(last.x, box.x), Math.min(last.y, box.y)];
    boxes[boxes.length - 1] = {
      x,
      y,
      width: Math.max(last.x + last.width, box.x + box.width) - x,
      height: Math.max(last.y + last.height, box.y + box.height) - y,
    };
  }
  return boxes;
}

function isBeside(one: ShareBox, other: ShareBox): boolean {
  const together = Math.min(one.y + one.height, other.y + other.height) - Math.max(one.y, other.y);
  const gap = Math.max(one.x, other.x) - Math.min(one.x + one.width, other.x + other.width);
  return together > Math.min(one.height, other.height) / 2 && gap < NEXT_WORD;
}
/** Share of the width of a page between two words of a line, at most. */
const NEXT_WORD = 0.03;
