import type { ItemNumber } from '../blocks.ts';
import { firstWord, isInk, lettersIn, lineOf, styleOf, textIn, type Line } from './lines.ts';

/** "1.", "a)", "(٣)", "14-2": what begins an item. In Arabic lines, the dash or the dot may stand first. */
const LABEL =
  /^(?:[•●○◦▪■❖➢➤✓–\-*·\uE000-\uF8FF]|\(?(?:\p{Nd}{1,3}|\p{L}\u0640?|[ivx]{1,4}|[IVX]{1,4})[.)-]|\(\p{Nd}{1,3}\)|\((?:\p{L}\u0640?|[ivx]{1,4})\)|[.)]\p{Nd}{1,3}|-?\p{Nd}{1,2}[-–]\p{Nd}{0,2}-?)$/u;

/** The label of a line, if it has more than that. */
export function labelOf(line: Line): string | undefined {
  const word = firstWord(line);
  const ink = line.cells.reduce((sum, { letters }) => sum + letters.filter(isInk).length, 0);
  const text = textIn(word);
  return ink > word.length && LABEL.test(text) ? text : undefined;
}

const ARROW = /^[▶►▸]$/;
/** A share of the size of the letters. The room between two words is a quarter of it. */
const APART = 0.8;

/**
 * An arrow, or the small "o" that Word draws before an item of a list in a list. The "o" is a word in the font of the
 * text. Where nobody asked for the fonts, the room says it: an item stands apart from its sign.
 */
export function signOf(line: Line): string | undefined {
  const word = firstWord(line);
  const [sign] = word;
  const next = lettersIn(line).find((one) => isInk(one) && one !== sign);
  if (sign === undefined || next === undefined || word.length !== 1) return undefined;
  if (ARROW.test(sign.text)) return sign.text;
  if (sign.text !== 'o') return undefined;
  const [own, others] = [sign, next].map((one) => styleOf(one).look?.font);
  const room = Math.max(next.left - sign.right, sign.left - next.right);
  const isSign = own === undefined ? room > sign.size * APART : own !== others;
  return isSign ? sign.text : undefined;
}

const SIGN = /^[•●○◦▪■❖➢➤✓▶►▸\uE000-\uF8FF]$/u;

/**
 * A sign so small that it became a line of its own goes back to the line it stands before. Undefined if there
 * is none. A dash or a letter is no such sign, since it can belong to the text.
 */
export function withItsSign([sign, text, ...rest]: readonly Line[]): Line[] | undefined {
  if (sign === undefined || text === undefined) return undefined;
  const [one, more] = lettersIn(sign).filter(isInk);
  if (one === undefined || more !== undefined || !SIGN.test(one.text)) return undefined;
  const isHere = Math.abs(sign.baseline - text.baseline) < text.size * 0.7;
  if (!isHere) return undefined;
  return [lineOf([...sign.cells, ...text.cells], text.isRtl), ...rest];
}

/** ".1" of an Arabic line is "1." and a dot of a font of its own is a dot. */
export const plainLabel = (label: string): string =>
  /^[\uE000-\uF8FF]$/.test(label) ? '•' : label.replace(/^([.)])(\p{Nd}+)$/u, '$2$1');

const ROMAN: Readonly<Record<string, number>> = { i: 1, v: 5, x: 10 };
function roman(text: string): number | undefined {
  let sum = 0;
  const values = Array.from(text.toLowerCase(), (letter) => ROMAN[letter] ?? NaN);
  for (const [at, value] of values.entries()) sum += value < (values[at + 1] ?? 0) ? -value : value;
  return Number.isNaN(sum) || sum < 1 ? undefined : sum;
}
const ABJAD = 'أبجدهوزحطيكلمنسعفصقرشتثخذضظغ';
const ALIFBATA = 'أبتثجحخدذرزسشصضطظعغفقكلمنهوي';

/** Everything that this label can mean, the likeliest first. "i." is a letter or a number. */
export function numbersOf(label: string): ItemNumber[] {
  const bare = label.replace(/[().\-–\u0640]/g, '');
  const all: ItemNumber[] = [];
  const add = (style: ItemNumber['style'], value: number | undefined) => {
    if (value !== undefined && value > 0) all.push({ style, value });
  };
  // "14-2" is an article of a law, no number of a list.
  if (/^\d{1,3}$/.test(bare) && !/\d[-–]\d/.test(label)) add('decimal', Number(bare));
  if (/^[\u0660-\u0669]{1,3}$/.test(bare) && !/\p{Nd}[-–]\p{Nd}/u.test(label))
    add('arabic-indic', Number(bare.replace(/./g, (digit) => String(digit.charCodeAt(0) - 0x660))));
  if (/^[ivx]+$/.test(bare)) add('i', roman(bare));
  if (/^[IVX]+$/.test(bare)) add('I', roman(bare));
  if (/^[a-z]$/.test(bare)) add('a', bare.charCodeAt(0) - 96);
  if (/^[A-Z]$/.test(bare)) add('A', bare.charCodeAt(0) - 64);
  const letter = bare === 'ا' ? 'أ' : bare;
  if (letter.length === 1) {
    add('abjad', ABJAD.indexOf(letter) + 1);
    add('alifbata', ALIFBATA.indexOf(letter) + 1);
  }
  return all;
}

/**
 * What the numbers of a list mean. The labels before and after decide between two readings: "h, i, j" and
 * "i, ii, iii", or "أ ب ج" and "أ ب ت".
 */
export function numbersInList(labels: readonly string[]): (ItemNumber | undefined)[] {
  const all = labels.map(numbersOf);
  const follows = (one: ItemNumber, others: readonly ItemNumber[] | undefined, by: number) =>
    others?.some(({ style, value }) => style === one.style && value === one.value + by) === true;
  return all.map((own, at) => {
    const near = own
      .map((one) => ({
        one,
        fits: Number(follows(one, all[at - 1], -1)) + Number(follows(one, all[at + 1], 1)),
      }))
      .sort((a, b) => b.fits - a.fits)[0];
    if (near === undefined) return undefined;
    // A letter alone after which nothing follows: "x" and "v" are letters more often than numbers.
    const isAlone = near.fits === 0 && /^[^\p{Nd}]*[vxVX][^\p{Nd}]*$/u.test(labels[at] ?? '');
    return isAlone ? (own.find(({ style }) => /^[aA]$/.test(style)) ?? near.one) : near.one;
  });
}
