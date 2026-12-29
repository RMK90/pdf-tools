import type { Box } from '@pdf-tools/reading';
import type { SeenSign } from './digit-net.ts';
import type { LineFacts } from './digit-strip.ts';
import { boxOf, cutOut, levelled, turnedRound, type Cut } from './numbers.ts';
import { typedText } from './page.ts';
import type { Grey } from './picture.ts';
import type { RawLine, RawWord } from './tesseract.ts';

/** Sees digits and their signs in a picture, from the left. */
export type SeeDigits = (cut: Grey, line: LineFacts) => readonly SeenSign[];

/** From 0 to 1, of the least sure sign. Below it, what the engine read stays. */
const SURE = 0.5;
/** Where the engine read letters, or nothing at all. */
const VERY_SURE = 0.9;
/** From 0 to 100. The engine is surer of nine in ten words of letters, and of few numbers in ٠ to ٩. */
const DOUBT = 80;
/** A number that was taken for letters was never taken for more. */
const MOST_LETTERS = 6;
const INK = 140;

/**
 * The Arabic data knows only ٠ and ١ of the digits ٠ to ٩, and makes other signs or letters of the rest, or
 * cuts a number in pieces. So whatever may be such a number is looked at once more, by a small reader that
 * knows nothing but digits (docs/tools/recognition.md, "Numbers"). Words with other digits stay as they are.
 */
export function withEasternNumbers(
  lines: readonly RawLine[],
  page: { readonly picture: Grey; readonly slant: number },
  see: SeeDigits,
): readonly RawLine[] {
  const all = lines.flatMap(({ words }) => words);
  const usual = middleOf(all.filter(isWord).map(heightOf)) ?? 30;
  const inkOf = levelled(page.picture, page.slant);
  return lines.map((line) => {
    const { baseline } = line;
    const tall = heightIn(line, usual);
    const slope = (baseline.y1 - baseline.y0) / Math.max(1, baseline.x1 - baseline.x0);
    const footAt = (x: number) => baseline.y0 + slope * (x - baseline.x0);

    /** What stands in a box, or undefined where nothing is a number that is surely one. */
    const lookedAt = (group: readonly RawWord[], [x0, y0, x1, y1]: Box) => {
      const others = all.filter((word) => !group.includes(word)).map(boxOf);
      const foot = footAt((x0 + x1) / 2);
      // A box around a lone ٠ is as low as the sign itself, and digits beside it are cut off.
      const top = Math.round(Math.min(y0, foot - 0.75 * tall));
      const bottom = Math.round(Math.max(y1, foot + 0.1 * tall));
      const cut = cutOut(page.picture, page.slant, [x0, top, x1, bottom], others, 0.45 * tall);
      const seen = see(cut, { tall, middle: foot - 0.31 * tall - cut.top });
      const letters = line.words.filter((word) => !group.includes(word) && isWord(word));
      const isAtWord = letters.some(
        ({ bbox }) => x0 - bbox.x1 < 0.2 * tall && bbox.x0 - x1 < 0.2 * tall,
      );
      return withNumbers(group, partsOf(seen, cut), { y0, y1, isAtWord });
    };

    const groups = groupsIn(line.words, tall);
    const words = groups.flatMap((group) =>
      group.every(mayBeNumber) ? (lookedAt(group, around(group)) ?? group) : group,
    );
    const others = [...words, ...all.filter((word) => !line.words.includes(word))];
    for (const box of leftOut(line, others, { tall, footAt, inkOf }))
      words.push(...(lookedAt([], box) ?? []));
    const isChanged = words.some((word) => !line.words.includes(word));
    if (!isChanged) return line;
    // A line of numbers alone runs as the text of the page does. New words go to their places.
    const own = words.length === line.words.length ? words : inOrder(words, line.words);
    return { ...line, isLtr: false, words: own };
  });
}

const letters = (text: string) => typedText(text).match(/\p{L}/gu)?.length ?? 0;
const isWord = ({ text, confidence }: RawWord) => confidence > DOUBT && letters(text) > 2;
const heightOf = ({ bbox }: RawWord) => bbox.y1 - bbox.y0;
const middleOf = (values: readonly number[]): number | undefined =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];

function mayBeNumber({ text, confidence }: RawWord): boolean {
  const count = letters(text);
  if (/[A-Za-z]/.test(text)) return false;
  return count === 0 || /\p{Nd}/u.test(text) || (confidence < DOUBT && count <= MOST_LETTERS);
}

/** How tall its words are. A line of numbers alone says it by its digits, which are two thirds as tall. */
function heightIn({ words }: RawLine, usual: number): number {
  const own = middleOf(words.filter(isWord).map(heightOf));
  return own ?? Math.max(0.7 * usual, 1.5 * (middleOf(words.map(heightOf)) ?? 0));
}

/** Words that may be numbers and stand side by side are looked at together: some are pieces of one. */
function groupsIn(words: readonly RawWord[], tall: number): RawWord[][] {
  const groups: RawWord[][] = [];
  for (const word of words) {
    const last = groups.at(-1);
    const [a, b] = [last?.at(-1)?.bbox, word.bbox];
    const gap = a === undefined ? Infinity : Math.max(a.x0 - b.x1, b.x0 - a.x1);
    if (last?.every(mayBeNumber) === true && mayBeNumber(word) && gap < tall) last.push(word);
    else groups.push([word]);
  }
  return groups;
}

const around = (words: readonly RawWord[]): Box => {
  const boxes = words.map(boxOf);
  return [
    Math.min(...boxes.map(([left]) => left)),
    Math.min(...boxes.map(([, top]) => top)),
    Math.max(...boxes.map(([, , right]) => right)),
    Math.max(...boxes.map(([, , , bottom]) => bottom)),
  ];
};

/** One part of what was seen, up to the next space: signs, and from where to where on the page. */
interface Part {
  readonly signs: readonly SeenSign[];
  readonly from: number;
  readonly to: number;
}

function partsOf(seen: readonly SeenSign[], { left, width, ...cut }: Cut): Part[] {
  const place = ({ at }: SeenSign) => left + at * width;
  const parts: Part[] = [];
  let [signs, from]: [SeenSign[], number] = [[], cut.from];
  const end = (to: number) => {
    if (signs.length > 0) parts.push({ signs, from, to });
    [signs, from] = [[], to];
  };
  for (const [index, sign] of seen.entries()) {
    // The dots that lead from a heading to the number of its page are a part of their own.
    const isDot = (at: number) => seen[at]?.sign === '.';
    const isLeader = (at: number) =>
      isDot(at) &&
      [at - 2, at - 1, at].some((one) => isDot(one) && isDot(one + 1) && isDot(one + 2));
    const before = seen[index - 1];
    if (sign.sign === ' ') end(place(sign));
    else {
      if (before !== undefined && signs.length > 0 && isLeader(index) !== isLeader(index - 1))
        end((place(before) + place(sign)) / 2);
      signs.push(sign);
    }
  }
  end(cut.to);
  return parts;
}

/** From where to where on the page, and whether a word of letters stands right beside it. */
interface Place {
  readonly y0: number;
  readonly y1: number;
  readonly isAtWord: boolean;
}

/** The words of a group with the numbers that were seen in place of what the engine made of them. */
function withNumbers(
  group: readonly RawWord[],
  parts: readonly Part[],
  place: Place,
): RawWord[] | undefined {
  const words: RawWord[] = [];
  let isChanged = false;
  /** Words and parts that lie over each other, as few together as possible. */
  const open = new Set(parts);
  const waiting = new Set(group);
  const meets = ({ from, to }: Part, { bbox }: RawWord) =>
    Math.min(to, bbox.x1) - Math.max(from, bbox.x0) > 0.35 * Math.min(to - from, bbox.x1 - bbox.x0);
  while (open.size + waiting.size > 0) {
    const ownParts: Part[] = [];
    const ownWords: RawWord[] = [];
    const [part] = open;
    const [word] = waiting;
    if (part !== undefined) {
      ownParts.push(part);
      open.delete(part);
    } else if (word !== undefined) {
      ownWords.push(word);
      waiting.delete(word);
    }
    for (let isMore = true; isMore;) {
      isMore = false;
      for (const one of waiting)
        if (ownParts.some((other) => meets(other, one))) {
          ownWords.push(one);
          waiting.delete(one);
          isMore = true;
        }
      for (const one of open)
        if (ownWords.some((other) => meets(one, other))) {
          ownParts.push(one);
          open.delete(one);
          isMore = true;
        }
    }
    const read = ownParts.length === 0 ? undefined : numbersIn(ownWords, ownParts, place);
    isChanged ||= read !== undefined;
    words.push(...(read ?? ownWords));
  }
  return isChanged ? words : undefined;
}

const DIGIT = '[\\u0660-\\u0669\\u06F0-\\u06F9]';
const NUMBER = new RegExp(
  `^(x?)([-.,:%/(]*)(${DIGIT}+(?:[-.,:/]${DIGIT}+)*)([-.,:%/)]*)(x?)$`,
  'u',
);

function numbersIn(
  group: readonly RawWord[],
  parts: readonly Part[],
  place: Place,
): RawWord[] | undefined {
  const [only] = parts;
  if (group.length > 1 && parts.length === 1 && only !== undefined) {
    // A word that stands by itself beside the number stays by itself.
    const [first, last] = [group[0], group.at(-1)];
    const isLetters = (word?: RawWord) =>
      word !== undefined && letters(word.text) > 0 && !/\p{Nd}/u.test(typedText(word.text));
    const [isAtRight, isAtLeft] = [
      only.signs.at(-1)?.sign === 'x' && isLetters(first),
      only.signs[0]?.sign === 'x' && isLetters(last),
    ];
    if (isAtRight !== isAtLeft) {
      const [word, rest] = isAtRight ? [first, group.slice(1)] : [last, group.slice(0, -1)];
      if (word === undefined) return undefined;
      const { signs, from, to } = only;
      const own = isAtRight
        ? { signs: signs.slice(0, -1), from, to: Math.min(to, word.bbox.x0) }
        : { signs: signs.slice(1), from: Math.max(from, word.bbox.x1), to };
      const read = own.from < own.to ? numbersIn(rest, [own], place) : undefined;
      return read === undefined ? undefined : isAtRight ? [word, ...read] : [...read, word];
    }
  }

  const engine = group.map((word) => typedText(word.text)).join('');
  // Letters beside a number, as in «و٢٠١٩», come from the engine, which knows them.
  const [, start = '', middle = '', end = ''] =
    /^(\P{Nd}*\p{L}\p{M}*)?(\P{L}*)(\p{L}.*)?$/u.exec(engine) ?? [];
  const isLetters = letters(engine) > 0 && !/\p{Nd}/u.test(middle);
  const isDoubted = group.some(({ confidence }) => confidence < DOUBT);
  const isStrange = group.length === 0 || isLetters || !(isDoubted || /\p{Nd}/u.test(engine));
  const least = isStrange ? VERY_SURE : SURE;
  let hasNumber = false;
  const words: RawWord[] = [];
  for (const { signs, from, to } of parts) {
    const own = withOneKind(signs);
    const text = own.map(({ sign }) => sign).join('');
    const [, before = '', atLeft = '', number, atRight = '', after = ''] = NUMBER.exec(text) ?? [];
    const isOnlySigns = /^[-.,:%/()]+$/.test(text);
    // A row of dots is no less a row for one that is not sure.
    const isLeader = /^\.{3,}$/.test(text);
    const sure = isLeader
      ? 1
      : Math.min(...own.filter(({ sign }) => sign !== 'x').map((sign) => sign.sure));
    if (sure < least || (number === undefined && !isOnlySigns)) return undefined;
    if (isLookalike(text, engine, group.length === 0 || place.isAtWord)) return undefined;
    // 0 is drawn as ٥ is, so where the engine is sure of 0 and 1 it knows better.
    const western = asWestern(number ?? '');
    if (!isDoubted && western !== '' && western === engine.replace(/\P{Nd}/gu, ''))
      return undefined;
    const isBeside = before !== '' || after !== '';
    if (isBeside) {
      if (parts.length > 1 || isLetters) return undefined;
      if ((before === '') !== (end === '') || (after === '') !== (start === '')) return undefined;
    } else if (letters(engine) > 1 && !isLetters) return undefined;
    hasNumber ||= number !== undefined;
    const typed =
      number === undefined
        ? turnedRound(text)
        : turnedRound(atRight) + withItsComma(number) + turnedRound(atLeft);
    const eastern = typed.replaceAll('%', '٪').replaceAll(',', '،');
    words.push({
      text: isBeside ? start + eastern + end : eastern,
      confidence: sure * 100,
      bbox: { x0: Math.round(from), y0: place.y0, x1: Math.round(to), y1: place.y1 },
    });
  }
  return hasNumber ? words.reverse() : undefined;
}

/**
 * A full stop or the dot before a line looks like ٠, and a rule like ١. So does the ا of a word that the
 * engine left out or cut off, with or without the sign after the word.
 */
function isLookalike(text: string, engine: string, isAtWord: boolean): boolean {
  return (
    text === '٠' || (text === '١' && engine === '|') || (isAtWord && /^[.,]?١[.,]?$/.test(text))
  );
}

/** The digits 0 to 9 that a number may be taken for, or '' if one of its digits is like none. */
const asWestern = (number: string) =>
  /^[١٥٩.,:/-]+$/.test(number)
    ? number
        .replace(/\P{Nd}/gu, '')
        .replace(/\p{Nd}/gu, (one) => ({ '١': '1', '٥': '0' })[one] ?? '9')
    : '';

/**
 * Print in a line that the engine left out: at most so far from its words as the number of a list stands.
 * What goes on above and below is a rule of a table, which looks like ١.
 */
function leftOut(
  line: RawLine,
  all: readonly RawWord[],
  {
    tall,
    footAt,
    inkOf,
  }: { tall: number; footAt: (x: number) => number; inkOf: (x: number, y: number) => number },
): Box[] {
  if (!line.words.some(isWord)) return [];
  const [x0, , x1] = around(line.words);
  const boxes: Box[] = [];
  let [start, last]: (number | undefined)[] = [undefined, undefined];
  const near = all.map(boxOf).filter(([, top, , bottom]) => {
    const foot = footAt((x0 + x1) / 2);
    return top < foot && bottom > foot - 0.7 * tall;
  });
  for (let x = Math.round(x0 - 4 * tall); x <= x1 + 4 * tall; x++) {
    const foot = footAt(x);
    const isRead = near.some(([left, , right]) => x >= left - 2 && x < right + 2);
    let hasInk = false;
    if (!isRead)
      for (let y = Math.round(foot - 0.7 * tall); y < foot && !hasInk; y++)
        hasInk = inkOf(x, y) < INK;
    if (hasInk) {
      start ??= x;
      last = x + 1;
    }
    if (start === undefined || last === undefined) continue;
    if (!isRead && x - last < 0.45 * tall && x < x1 + 4 * tall) continue;
    const isRule = [-1.05, 0.35].every((share) => {
      for (let at = start ?? 0; at < (last ?? 0); at++)
        if (inkOf(at, Math.round(foot + share * tall)) < INK) return true;
      return false;
    });
    if (!isRule && last - start < 6 * tall)
      boxes.push([start, Math.round(foot - 0.7 * tall), last, Math.round(foot)]);
    [start, last] = [undefined, undefined];
  }
  return boxes;
}

/** New words between those of the line, which stand in the order they are read: from the right. */
function inOrder(words: readonly RawWord[], known: readonly RawWord[]): RawWord[] {
  const middle = ({ bbox }: RawWord) => (bbox.x0 + bbox.x1) / 2;
  const isSorted = known.every(
    (word, at) => at === 0 || middle(word) <= middle(known[at - 1] ?? word),
  );
  return isSorted ? words.toSorted((a, b) => middle(b) - middle(a)) : [...words];
}

/**
 * ١ and 1, ٩ and 9 are drawn alike, and Persian has shapes of its own for ۴, ۵ and ۶ alone. Beside digits
 * that are surely of one kind they are of that kind too.
 */
function withOneKind(seen: readonly SeenSign[]): readonly SeenSign[] {
  const has = (digits: RegExp) => seen.some(({ sign }) => digits.test(sign));
  const start = has(/[\u06F4-\u06F6]/u) && !has(/[\u0664-\u0666]/u) ? 0x6f0 : 0x660;
  if (!has(/[\u0660\u0662-\u0668\u06F4-\u06F6]/u)) return seen;
  return seen.map((one) => {
    const digit = /[19\u0660-\u0669\u06F4-\u06F6]/u.test(one.sign)
      ? (one.sign.codePointAt(0) ?? 0) & 15
      : -1;
    return digit < 0 ? one : { ...one, sign: String.fromCodePoint(start + digit) };
  });
}

/** One shape serves for thousands and for the point: three digits after each are thousands. */
function withItsComma(number: string): string {
  const isThousands = /^(?![\u0660\u06F0])\p{Nd}{1,3}(?:,\p{Nd}{3})+(?!\p{Nd}|,)/u.test(number);
  return number.replaceAll(',', isThousands ? '٬' : '٫');
}
