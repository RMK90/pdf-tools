import { matches } from '../compare/myers.ts';
import type { Alignment } from './paragraph.ts';

/** A letter as the line has it now. One sign can stand for two letters. */
export interface OldLetter {
  readonly letter: string | undefined;
  readonly left: number;
  readonly right: number;
}

/** A part of the changed line, from the left to the right. */
export type Piece<Letter extends OldLetter = OldLetter> =
  | { readonly kind: 'kept'; readonly from: Letter }
  /** Written like "beside", and at its place in the file: instead of it, or next to it. */
  | {
      readonly kind: 'new';
      readonly letter: string;
      readonly beside: Letter;
      readonly side: 'instead' | 'before' | 'after';
    }
  /** Between two words. With "after", it is the gap that the old line has behind that word. */
  | { readonly kind: 'gap'; readonly after?: number };

const textOf = (word: readonly OldLetter[]) =>
  word.map(({ letter }) => letter ?? '\uFFFD').join('');

/** Keeps as much of the line as it can, so that the letters which stay are the ones of the file. */
export function piecesOf<Letter extends OldLetter>(
  words: readonly (readonly Letter[])[],
  to: string,
): Piece<Letter>[] {
  const wanted = to === '' ? [] : to.split(' ');
  const before = pairsOf(words.map(textOf), wanted);
  const pieces: Piece<Letter>[] = [];
  let last: number | undefined;
  for (const [at, text] of wanted.entries()) {
    const own = before[at];
    if (at > 0)
      pieces.push({
        kind: 'gap',
        ...(own !== undefined && last !== undefined && own === last + 1 ? { after: last } : {}),
      });
    if (own !== undefined) pieces.push(...changedWord(words[own] ?? [], text));
    else {
      // A word of its own looks like the one before it, or behind it at the start of the line.
      const near = words[lastBefore(before, at)]?.at(-1);
      const next = words[0]?.[0];
      const beside = near ?? next;
      if (beside !== undefined)
        for (const letter of text)
          pieces.push({ kind: 'new', letter, beside, side: near ? 'after' : 'before' });
    }
    last = own;
  }
  return pieces;
}

const lastBefore = (before: readonly (number | undefined)[], at: number) =>
  before.slice(0, at).findLast((one) => one !== undefined) ?? -1;

/** For each new word, the old one that it was made of. */
function pairsOf(from: readonly string[], to: readonly string[]): (number | undefined)[] {
  const pairs = new Array<number | undefined>(to.length).fill(undefined);
  let [a, b] = [0, 0];
  for (const [nextA, nextB] of [...matches(from, to), [from.length, to.length] as const]) {
    for (const [one, other] of alikeIn(from.slice(a, nextA), to.slice(b, nextB)))
      pairs[b + other] = a + one;
    if (nextB < to.length) pairs[nextB] = nextA;
    [a, b] = [nextA + 1, nextB + 1];
  }
  return pairs;
}

/** Pairs in order, with as many letters in common as can be. */
function alikeIn(from: readonly string[], to: readonly string[]): (readonly [number, number])[] {
  const [n, m] = [from.length, to.length];
  const best = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const worth = (a: number, b: number) => 0.5 + sameEnds(from[a] ?? '', to[b] ?? '');
  for (let a = n - 1; a >= 0; a--)
    for (let b = m - 1; b >= 0; b--)
      (best[a] as Float64Array)[b] = Math.max(
        best[a + 1]?.[b] ?? 0,
        best[a]?.[b + 1] ?? 0,
        (best[a + 1]?.[b + 1] ?? 0) + worth(a, b),
      );
  const pairs: (readonly [number, number])[] = [];
  for (let [a, b] = [0, 0]; a < n && b < m;) {
    if (best[a]?.[b] === (best[a + 1]?.[b + 1] ?? 0) + worth(a, b)) pairs.push([a++, b++]);
    else if (best[a]?.[b] === best[a + 1]?.[b]) a++;
    else b++;
  }
  return pairs;
}

function sameEnds(one: string, other: string): number {
  const most = Math.min(one.length, other.length);
  let start = 0;
  while (start < most && one[start] === other[start]) start++;
  let end = 0;
  while (end < most - start && one.at(-1 - end) === other.at(-1 - end)) end++;
  return start + end;
}

/** What two words begin and end with stays. */
function changedWord<Letter extends OldLetter>(
  word: readonly Letter[],
  text: string,
): Piece<Letter>[] {
  let [from, start] = [0, 0];
  for (const { letter } of word) {
    if (letter === undefined || letter === '' || !text.startsWith(letter, start)) break;
    start += letter.length;
    from++;
  }
  let [to, end] = [word.length, text.length];
  while (to > from) {
    const letter = word[to - 1]?.letter;
    if (!letter || end - letter.length < start || !text.endsWith(letter, end)) break;
    end -= letter.length;
    to--;
  }
  const kept = (letters: readonly Letter[]) =>
    letters.map((one): Piece<Letter> => ({ kind: 'kept', from: one }));
  const beside = to > from ? word[from] : (word[from - 1] ?? word[from]);
  const side = to > from ? 'instead' : from > 0 ? 'after' : 'before';
  return [
    ...kept(word.slice(0, from)),
    ...(beside === undefined
      ? []
      : Array.from(text.slice(start, end), (letter): Piece<Letter> => ({
          kind: 'new',
          letter,
          beside,
          side,
        }))),
    ...kept(word.slice(to)),
  ];
}

export interface Placed<Letter extends OldLetter> {
  readonly piece: Exclude<Piece<Letter>, { kind: 'gap' }>;
  readonly left: number;
  readonly width: number;
}
export interface PlacedGap {
  readonly after?: number;
  readonly left: number;
  readonly right: number;
}

export type Layout<Letter extends OldLetter = OldLetter> =
  | {
      readonly fits: true;
      readonly placed: readonly Placed<Letter>[];
      readonly gaps: readonly PlacedGap[];
      readonly left: number;
      readonly right: number;
      /** Where a place of the old line is now, for rules and links that belong to a word. */
      readonly newPlace: (place: number) => number;
    }
  /** So many letters of the new text have room. */
  | { readonly fits: false; readonly fitting: number };

export interface Order<Letter extends OldLetter> {
  readonly words: readonly (readonly Letter[])[];
  readonly to: string;
  readonly widthOf: (letter: string, beside: Letter) => number;
  /** How wide a letter that stays is now, if it is drawn with another font than before. */
  readonly widthOfKept?: (letter: Letter) => number;
  /** How wide a space is that the line gets anew. */
  readonly space: number;
  readonly alignment: Alignment;
  /** How much farther the line can go, on each side. */
  readonly room: { readonly left: number; readonly right: number };
}

/** A space can shrink to this share of itself, and grow to that. */
const [NARROWEST, WIDEST] = [0.65, 2];
const NOTHING = 0.01;

export function layoutOf<Letter extends OldLetter>(order: Order<Letter>): Layout<Letter> {
  const made = tryLayout(order);
  if (made !== undefined) return made;
  // How far one can type, for the mark in the field.
  const letters = Array.from(order.to);
  let [fits, over] = [0, letters.length];
  while (over - fits > 1) {
    const middle = Math.floor((fits + over) / 2);
    const to = letters.slice(0, middle).join('').trimEnd();
    if (tryLayout({ ...order, to }) === undefined) over = middle;
    else fits = middle;
  }
  return { fits: false, fitting: fits };
}

function tryLayout<Letter extends OldLetter>({
  words,
  to,
  widthOf,
  widthOfKept,
  space,
  alignment,
  room,
}: Order<Letter>): Extract<Layout<Letter>, { fits: true }> | undefined {
  const pieces = piecesOf(words, to);
  const edges = words.map((word) => ({
    left: word[0]?.left ?? 0,
    right: Math.max(...word.map(({ right }) => right)),
  }));
  const [oldLeft, oldRight] = [edges[0]?.left ?? 0, edges.at(-1)?.right ?? 0];
  const gapAfter = (at: number) => (edges[at + 1]?.left ?? 0) - (edges[at]?.right ?? 0);
  const gaps = pieces.flatMap((piece) =>
    piece.kind === 'gap' ? [piece.after === undefined ? space : gapAfter(piece.after)] : [],
  );
  const all = gaps.reduce((sum, gap) => sum + gap, 0);
  const row = inRow(pieces, words, widthOf, widthOfKept);
  const inks = row.width;
  const wanted = inks + all;
  const isEmpty = pieces.length === 0;

  /** The line with its spaces made wider or narrower, or undefined where they would look wrong. */
  const spread = (width: number): number | undefined => {
    if (gaps.length === 0) return Math.abs(width - inks) < NOTHING ? 1 : undefined;
    const [each, usual] = [(width - inks) / gaps.length, all / gaps.length];
    const isNarrow = each < Math.min(space, usual) * NARROWEST - NOTHING;
    const isWide = each > Math.max(space, usual) * WIDEST + NOTHING;
    return isNarrow || isWide || usual <= 0 ? undefined : each / usual;
  };
  const { kind, limit = Infinity } = alignment;
  const most = {
    left: oldLeft - room.left,
    // A line that is too long already can stay so.
    right: Math.max(oldRight, Math.min(oldRight + room.right, limit)),
  };
  let [left, share] = [oldLeft, 1];
  const middle = (oldLeft + oldRight) / 2;
  const widest =
    kind === 'start'
      ? most.right - oldLeft
      : kind === 'end'
        ? oldRight - most.left
        : kind === 'both'
          ? oldRight - oldLeft
          : 2 * Math.min(most.right - middle, middle - most.left);
  if (!isEmpty && (wanted > widest + NOTHING || (kind === 'both' && wanted < widest - NOTHING))) {
    const found = spread(widest);
    // A line that became much shorter ends early, as the last one of a paragraph does.
    if (found === undefined && wanted > widest) return undefined;
    share = found ?? 1;
  }
  const width = inks + all * share;
  if (kind === 'end') left = oldRight - width;
  if (kind === 'middle') left = middle - width / 2;

  const placed: Placed<Letter>[] = [];
  const placedGaps: PlacedGap[] = [];
  let [shift, nth] = [left, 0];
  for (const [at, piece] of pieces.entries()) {
    const { left: from, width: own } = row.places[at] ?? { left: 0, width: 0 };
    if (piece.kind === 'gap') {
      const gap = (gaps[nth++] ?? 0) * share;
      const start = shift + from;
      placedGaps.push({
        ...(piece.after === undefined ? {} : { after: piece.after }),
        left: start,
        right: start + gap,
      });
      shift += gap;
    } else placed.push({ piece, left: shift + from, width: own });
  }
  return {
    fits: true,
    placed,
    gaps: placedGaps,
    left,
    right: left + width,
    newPlace: placesOf(words, pieces, placed, { left, right: left + width }),
  };
}

/** The letters one behind the other, with nothing between the words. */
function inRow<Letter extends OldLetter>(
  pieces: readonly Piece<Letter>[],
  words: readonly (readonly Letter[])[],
  widthOf: Order<Letter>['widthOf'],
  widthOfKept: Order<Letter>['widthOfKept'] = ({ left, right }) => right - left,
) {
  // Letters that stood side by side keep their distance, which can be less than their width.
  const next = new Map<Letter, Letter>();
  for (const word of words)
    for (const [at, letter] of word.entries()) {
      const other = word[at + 1];
      if (other !== undefined) next.set(letter, other);
    }
  const places: { left: number; width: number }[] = [];
  let [pen, width] = [0, 0];
  let last: { readonly letter: Letter; readonly left: number; readonly grown: number } | undefined;
  for (const piece of pieces) {
    if (piece.kind === 'gap') {
      places.push({ left: width, width: 0 });
      pen = width;
      last = undefined;
      continue;
    }
    const own =
      piece.kind === 'kept' ? widthOfKept(piece.from) : widthOf(piece.letter, piece.beside);
    if (piece.kind === 'kept' && last !== undefined && next.get(last.letter) === piece.from)
      pen = last.left + piece.from.left - last.letter.left + last.grown;
    places.push({ left: pen, width: own });
    last =
      piece.kind === 'kept'
        ? { letter: piece.from, left: pen, grown: own - (piece.from.right - piece.from.left) }
        : undefined;
    pen += own;
    width = Math.max(width, pen);
  }
  return { places, width };
}

function placesOf<Letter extends OldLetter>(
  words: readonly (readonly Letter[])[],
  pieces: readonly Piece<Letter>[],
  placed: readonly Placed<Letter>[],
  line: { readonly left: number; readonly right: number },
): (place: number) => number {
  const wordOf = new Map(words.flatMap((word, at) => word.map((letter) => [letter, at] as const)));
  /** The new words, with the old one that each was made of. */
  const made: { left: number; right: number; from: number | undefined }[] = [];
  const inside: (readonly [number, number])[] = [];
  let nth = 0;
  let isNew = true;
  for (const piece of pieces) {
    if (piece.kind === 'gap') {
      isNew = true;
      continue;
    }
    const own = placed[nth++];
    if (own === undefined) continue;
    if (isNew) made.push({ left: own.left, right: own.left, from: undefined });
    isNew = false;
    const word = made.at(-1);
    if (word === undefined) continue;
    word.right = Math.max(word.right, own.left + own.width);
    if (piece.kind === 'kept') {
      word.from = wordOf.get(piece.from);
      const old = words[word.from ?? 0];
      if (old?.[0] !== piece.from) inside.push([piece.from.left, own.left]);
    } else if (piece.side === 'instead') word.from = wordOf.get(piece.beside);
  }
  const anchors: (readonly [number, number])[] = [...inside];
  let end = line.left;
  for (const [at, word] of words.entries()) {
    const own = made.find(({ from }) => from === at);
    const [left, right] = [word[0]?.left ?? 0, Math.max(...word.map((one) => one.right))];
    // A word that is gone is where the line goes on without it.
    anchors.push([left, own?.left ?? end], [right, own?.right ?? end]);
    end = own?.right ?? end;
  }
  anchors.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return (place) => {
    const [first, last] = [anchors[0], anchors.at(-1)];
    if (first === undefined || last === undefined) return place;
    if (place <= first[0]) return place + first[1] - first[0];
    if (place >= last[0]) return place + last[1] - last[0];
    const at = anchors.findIndex(([from]) => from >= place);
    const [one, other] = [anchors[at - 1] ?? first, anchors[at] ?? last];
    if (Math.abs(other[0] - place) < NOTHING) return other[1];
    return one[1] + ((place - one[0]) / (other[0] - one[0])) * (other[1] - one[1]);
  };
}
