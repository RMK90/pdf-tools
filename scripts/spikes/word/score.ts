import { textOfBlock, type Block } from './blocks.ts';

/** The yardstick. What each number means is in docs/studies/pdf-to-word.md. */
export interface Wanted {
  readonly kind: 'heading' | 'paragraph' | 'item' | 'caption' | 'other' | 'table';
  /** The text of its first line. Of a table, all its text. */
  readonly line: string;
  readonly isRtl: boolean;
  readonly columns?: number;
  readonly rows?: readonly [number, number];
}

/** As in S37: without vowel marks, stretching signs and direction marks, and shapes as letters. */
export const wordsIn = (text: string): string[] =>
  text
    .normalize('NFKC')
    .replace(/[\u0640\u00AD\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .normalize('NFD')
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .normalize('NFC')
    .replaceAll('ی', 'ي')
    .replaceAll('ھ', 'ه')
    .match(/[\p{L}\p{N}\p{M}\uFFFD]+(?:[.,][0-9]+)*/gu) ?? [];

/** The letters of a word in one fixed order, so that a word also matches when its letters are turned round. */
const keyOf = (word: string) => Array.from(word.toLowerCase()).sort().join('');

export function rightWords(wanted: readonly string[], given: readonly string[]): number {
  const have = new Map<string, number>();
  for (const word of given) have.set(word, (have.get(word) ?? 0) + 1);
  return wanted.filter((word) => {
    const count = have.get(word) ?? 0;
    if (count > 0) have.set(word, count - 1);
    return count > 0;
  }).length;
}

/** The longest row of words that stand one after the other in both, other words between them or not. */
export function inOrder(wanted: readonly string[], given: readonly string[]): number {
  let row = new Uint32Array(given.length + 1);
  for (const word of wanted) {
    const next = new Uint32Array(given.length + 1);
    for (const [at, other] of given.entries())
      next[at + 1] =
        word === other ? (row[at] ?? 0) + 1 : Math.max(row[at + 1] ?? 0, next[at] ?? 0);
    row = next;
  }
  return row.at(-1) ?? 0;
}

const LABEL = /^(?:[•●\-–]|\(?(?:\p{N}{1,3}|\p{L})[.)]|-?\p{N}{1,2}-\p{N}{0,2}-?|\p{N}{1,2})\s+/u;
const keysOf = (text: string) => wordsIn(text.trim().replace(LABEL, '')).map(keyOf);

/** How much of the line stands at the beginning of the text, from 0 to 1. */
function likeness(line: readonly string[], text: readonly string[]): number {
  if (line.length === 0) return 0;
  return rightWords(line, text.slice(0, line.length + 1)) / line.length;
}
const ALIKE = 0.6;

export interface Structure {
  /** Beginnings of headings, paragraphs, items and captions. */
  readonly wanted: number;
  readonly found: number;
  /** Blocks that begin where nothing begins: a paragraph cut in two, or a line on its own. */
  readonly extra: number;
  /** Neighbours of the truth that follow each other in the text, too. */
  readonly pairs: number;
  readonly pairsInOrder: number;
  readonly headingsWanted: number;
  readonly headings: number;
  readonly wrongHeadings: number;
  readonly itemsWanted: number;
  readonly items: number;
  readonly directionsWanted: number;
  readonly directions: number;
  readonly tablesWanted: number;
  readonly tables: number;
  readonly tablesRight: number;
  readonly wrongTables: number;
}

export function scoreStructure(truth: readonly Wanted[], blocks: readonly Block[]): Structure {
  const texts = blocks.filter((block) => block.kind !== 'table');
  const begins = texts.map((block) => ({ block, keys: keysOf(textOfBlock(block)) }));
  const free = new Set(begins.filter(({ keys }) => keys.length > 0));
  const match = (line: string) => {
    const keys = keysOf(line);
    const [best] = [...free]
      .map((own) => ({ own, like: likeness(keys, own.keys) }))
      .sort((a, b) => b.like - a.like);
    if (best === undefined || best.like < ALIKE) return undefined;
    free.delete(best.own);
    return best.own.block;
  };

  const starts = truth.filter(({ kind }) => kind !== 'other' && kind !== 'table');
  const matched = starts.map((own) => ({ own, block: match(own.line) }));
  for (const { line } of truth.filter(({ kind }) => kind === 'other')) match(line);
  const tables = blocks.filter((block) => block.kind === 'table');
  const wantedTables = truth.filter(({ kind }) => kind === 'table');
  const inTables = new Set(wantedTables.flatMap(({ line }) => keysOf(line)));
  // The text of a table that was not found is counted as that, not as so many wrong paragraphs.
  const extra = [...free].filter(
    ({ keys }) => keys.filter((key) => inTables.has(key)).length < keys.length * 0.9,
  );

  const all = blocks.flatMap((block) => keysOf(textOfBlock(block)));
  const places = starts
    .filter(({ kind }) => kind !== 'caption')
    .map(({ line }) => placeOf(keysOf(line), all));
  const pairs = places.slice(1).map((place, at) => [places[at], place] as const);
  const known = pairs.filter(([one, other]) => one !== undefined && other !== undefined);

  const ofKind = (kind: Wanted['kind']) => matched.filter(({ own }) => own.kind === kind);
  const isKind = (kind: Wanted['kind']) => ofKind(kind).filter(({ block }) => block?.kind === kind);
  const given = matched.filter(({ block }) => block !== undefined);
  const rtl = given.filter(({ own }) => own.isRtl);
  const found = wantedTables.map((own) => tables.find((table) => holdsTable(own, table)));
  return {
    wanted: starts.length,
    found: given.length,
    extra: extra.length,
    pairs: pairs.length,
    pairsInOrder: known.filter(([one, other]) => (one ?? 0) < (other ?? 0)).length,
    headingsWanted: ofKind('heading').length,
    headings: isKind('heading').length,
    wrongHeadings: texts.filter(({ kind }) => kind === 'heading').length - isKind('heading').length,
    itemsWanted: ofKind('item').length,
    items: isKind('item').length,
    directionsWanted: rtl.length,
    directions: rtl.filter(({ block }) => block?.isRtl === true).length,
    tablesWanted: wantedTables.length,
    tables: found.filter((table) => table !== undefined).length,
    tablesRight: found.filter((table, at) => isRightTable(wantedTables[at], table)).length,
    wrongTables: tables.length - new Set(found.filter((table) => table !== undefined)).size,
  };
}

/** Where the line stands in all the text, also in the middle of a block. */
function placeOf(line: readonly string[], all: readonly string[]): number | undefined {
  let best = { at: -1, like: 0 };
  for (let at = 0; at < all.length; at++) {
    const like = likeness(line, all.slice(at, at + line.length));
    if (like > best.like) best = { at, like };
  }
  return best.like < ALIKE ? undefined : best.at;
}

const holdsTable = ({ line }: Wanted, table: Block): boolean => {
  const keys = keysOf(line);
  return rightWords(keys, keysOf(textOfBlock(table))) >= keys.length * 0.7;
};

function isRightTable(wanted: Wanted | undefined, table: Block | undefined): boolean {
  if (table?.kind !== 'table' || wanted?.rows === undefined) return false;
  const [least, most] = wanted.rows;
  const columns = Math.max(...table.rows.map((cells) => cells.length));
  return columns === wanted.columns && table.rows.length >= least && table.rows.length <= most;
}
