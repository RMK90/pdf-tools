import type { Box } from '@pdf-tools/reading';
import { typedText } from './page.ts';
import type { Grey } from './picture.ts';
import type { RawLine, RawWord } from './tesseract.ts';

/** Reads a picture that holds one number and nothing else. */
export type ReadNumber = (picture: Grey) => { readonly text: string; readonly confidence: number };

/** Of the second reading, from 0 to 100. Below it, the first reading stays. */
const SURE = 60;
/** Of one that adds to the first what stands before it, as in "4.3125" for "5". */
const SURE_OF_MORE = 40;
/** With this many unsure ones, the page has digits that the second reading does not know. */
const MOST = 0.5;
/** Of one that drops a digit of the first, where its width says so. */
const SURE_OF_LESS = 75;
/** So many numbers that both readings agree on tell how wide a digit of the page is. */
const AGREED = 4;
/** A number so many times as wide as its digits has lost at least one. */
const TOO_WIDE = 1.75;
/** Around the number, in dots. Without paper around it the engine reads worse. */
const PAPER = 12;
const INK = 140;

/**
 * The Arabic data loses digits, above all in a number that begins a line: "2030." comes out as "0.", and
 * the engine is sure of it. So the numbers of Arabic lines are read once more, each by itself, with the
 * data of a language in Latin letters, which knows 0 to 9 far better (docs/tools/recognition.md, "Numbers").
 *
 * It does not know ٠ to ٩ and says so: it is unsure of nearly all of them. A page where many of them are
 * left is left alone.
 */
export function withNumbersReadAgain(
  lines: readonly RawLine[],
  { picture, slant }: { readonly picture: Grey; readonly slant: number },
  read: ReadNumber,
  /** Words that need no second look: numbers in ٠ to ٩ that "digits.ts" has read. */
  isSettled: (word: RawWord) => boolean = () => false,
): readonly RawLine[] {
  const boxes = lines.flatMap(({ words }) => words.map(boxOf));
  const again = new Map<RawWord, ReturnType<ReadNumber> & { readonly shape: number }>();
  for (const { isLtr, words } of lines) {
    if (isLtr) continue;
    const tall = heights(words)[Math.floor(words.length / 2)] ?? 0;
    for (const word of words) {
      if (!isNumber(word.text) || isSettled(word)) continue;
      const own = boxOf(word);
      const others = boxes.filter((box) => box.some((side, at) => side !== own[at]));
      const high = own[3] - own[1];
      const cut = cutOut(picture, slant, own, others, 0.4 * Math.max(tall, high));
      again.set(word, { ...read(cut), shape: (own[2] - own[0]) / high });
    }
  }
  const unsure = [...again.values()].filter(({ confidence }) => confidence < SURE).length;
  if (unsure > again.size * MOST) return lines;
  const agreed = [...again]
    .filter(([{ text }, two]) => two.confidence >= SURE && digitsOf(text) === digitsOf(two.text))
    .map(([{ text }, { shape }]) => shape / digitsWide(text))
    .sort((a, b) => a - b);
  /** How wide a digit is, for its height. */
  const digit = agreed.length < AGREED ? undefined : agreed[Math.floor(agreed.length / 2)];
  const numbered = lines.map((line) => ({
    ...line,
    words: line.words.flatMap((word) => {
      const second = again.get(word);
      if (second === undefined) return [word];
      const text = typedNumber(second.text);
      const wide = digit && second.shape / digit;
      if (text !== undefined && isBetter(word.text, text, second.confidence, wide))
        return [{ ...word, text, confidence: second.confidence }];
      // A gap is better than the last digit of a number alone. A colon may stand apart from its number.
      const hasLost = wide !== undefined && wide > TOO_WIDE * digitsWide(word.text);
      return hasLost && !typedText(word.text).endsWith(':') ? [] : [word];
    }),
  }));
  return withItsCommas(numbered);
}

/** The width of a number in digits. The signs in it are narrow, but for the percent sign. */
const digitsWide = (text: string) =>
  Array.from(typedText(text)).reduce(
    (sum, sign) => sum + (/\p{Nd}/u.test(sign) ? 1 : sign === '%' ? 1.6 : 0.5),
    0,
  );

/** Whether the second reading takes the place of the first. "wide" is the width of the number, in digits. */
function isBetter(first: string, second: string, sure: number, wide: number | undefined): boolean {
  const off = (text: string) => (wide === undefined ? 0 : Math.abs(digitsWide(text) - wide));
  const fits = off(second) < off(first);
  const [before, after] = [digitsOf(first), digitsOf(second)];
  if (onlyLoses(first, second))
    return (
      // A digit at an end is rather one that the second reading has not seen, and a 1 is narrow by itself.
      fits &&
      sure >= SURE_OF_LESS &&
      before.length === after.length + 1 &&
      before[0] === after[0] &&
      before.at(-1) === after.at(-1) &&
      ones(before) === ones(after)
    );
  const adds = after.length > before.length && onlyLoses(second, first);
  return sure >= (addsPoint(first, second) || (adds && fits) ? SURE_OF_MORE : SURE);
}

/** Whether the second reading is a number with a point, and holds all digits of the first and more. */
function addsPoint(first: string, second: string): boolean {
  if (!/^\d+[.,]\d+$/.test(second)) return false;
  return digitsOf(second).length > digitsOf(first).length && onlyLoses(second, first);
}
const digitsOf = (text: string) => text.replaceAll(/\D/g, '');
const ones = (digits: string) => digits.split('1').length;

/** From here on, a page has commas in its numbers. */
const COMMAS = 3;
const WITH_COMMA = /^\d{1,3},\d{1,4}$/;

/** In poor print a comma inside of a number comes out as two dots: "5:75". A time and a scale stay. */
function withItsCommas(lines: readonly RawLine[]): readonly RawLine[] {
  const count = lines
    .flatMap(({ words }) => words)
    .filter(({ text }) => WITH_COMMA.test(typedText(text))).length;
  if (count < COMMAS) return lines;
  return lines.map((line) => ({
    ...line,
    words: line.words.map((word) => {
      const [, whole = '', part = ''] = /^(\d{1,3}):(\d{1,4})$/.exec(typedText(word.text)) ?? [];
      const mayBeOther = whole === '1' || (part.length === 2 && Number(part) < 60);
      return whole === '' || mayBeOther ? word : { ...word, text: `${whole},${part}` };
    }),
  }));
}

const heights = (words: readonly RawWord[]) =>
  words.map(({ bbox }) => bbox.y1 - bbox.y0).sort((a, b) => a - b);
const isNumber = (text: string) => /\p{Nd}/u.test(text) && !/\p{L}/u.test(typedText(text));

/**
 * Whether the second reading has nothing that the first has not. It can lose a digit too, or the point in
 * "2.6". A percent sign is new: the first reading takes it for digits, as in "9612.5" for "12.5%". So is a
 * point between the same digits, which the first reading often loses: "368" for "36.8".
 */
function onlyLoses(first: string, second: string): boolean {
  if (second.includes('%')) return false;
  const hasPoint = (text: string) => /\d[.,]\d/.test(text);
  if (hasPoint(second) && !hasPoint(first) && digitsOf(first) === digitsOf(second)) return false;
  const wanted = second.replaceAll(/\D/g, '');
  let found = 0;
  for (const sign of first) if (sign === wanted[found]) found++;
  return found === wanted.length;
}

const mirrored: Readonly<Record<string, string>> = {
  '(': ')',
  ')': '(',
};
export const turnedRound = (signs: string) =>
  Array.from(signs, (sign) => mirrored[sign] ?? sign)
    .reverse()
    .join('');

/**
 * A number between Arabic words as it is typed, from its signs as they stand from the left: the full stop
 * after "2030" stands at its left. A percent sign is typed after its number, on whichever side the page has
 * it. Undefined if it is no number.
 */
export function typedNumber(seen: string): string | undefined {
  const [, left = '', number, right = ''] =
    /^([.,:%()]*)(\d+(?:[.,:/-]\d+)*)([.,:%()]*)$/.exec(seen) ?? [];
  if (number === undefined) return undefined;
  const hasPercent = (left + right).includes('%');
  const [before, after] = [right, left].map((signs) => turnedRound(signs.replaceAll('%', '')));
  return `${before ?? ''}${number}${hasPercent ? '%' : ''}${after ?? ''}`;
}

/** What stands at a place of the level page: the one turned back by "slant" around its middle. */
export function levelled(picture: Grey, slant: number): (x: number, y: number) => number {
  const angle = (slant * Math.PI) / 180;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const { width, height, dots } = picture;
  const dot = (x: number, y: number) =>
    x < 0 || y < 0 || x >= width || y >= height ? 255 : (dots[y * width + x] ?? 255);
  return (x, y) => {
    if (slant === 0) return dot(x, y);
    const [across, down] = [x + 0.5 - width / 2, y + 0.5 - height / 2];
    const u = width / 2 + across * cos - down * sin - 0.5;
    const v = height / 2 + across * sin + down * cos - 0.5;
    const [left, top] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - left, v - top];
    return (
      (1 - b) * ((1 - a) * dot(left, top) + a * dot(left + 1, top)) +
      b * ((1 - a) * dot(left, top + 1) + a * dot(left + 1, top + 1))
    );
  };
}

/** With the place in the level page where it was cut out, and what of it is the word itself. */
export interface Cut extends Grey {
  readonly left: number;
  readonly top: number;
  readonly from: number;
  readonly to: number;
}

/**
 * The picture of one word with paper around it, cut along the lines of a page that leans by "slant".
 * Boxes are sometimes too narrow, so ink close beside it comes along, up to the next word. "reach" is how
 * close, in dots.
 */
export function cutOut(
  picture: Grey,
  slant: number,
  [x0, y0, x1, y1]: Box,
  others: readonly Box[],
  reach = 0.3 * (y1 - y0),
): Cut {
  const tall = y1 - y0;
  const inRow = others.filter(([, top, , bottom]) => Math.min(bottom, y1) > Math.max(top, y0));
  const least = Math.max(
    x0 - 2 * tall,
    ...inRow.filter(([left]) => left < x0).map((box) => box[2]),
  );
  const most = Math.min(
    x1 + 2 * tall,
    ...inRow.filter(([, , right]) => right > x1).map(([left]) => left),
  );

  const at = levelled(picture, slant);
  const hasInk = (x: number) => {
    for (let y = y0; y < y1; y++) if (at(x, y) < INK) return true;
    return false;
  };
  let [left, right] = [x0, x1];
  for (let x = x0 - 1; x >= least && left - x <= reach + 1; x--) if (hasInk(x)) left = x;
  for (let x = x1; x < most && x - right <= reach; x++) if (hasInk(x)) right = x + 1;

  const [fromX, fromY] = [left - 2, y0 - 3];
  const size = { width: right + 2 - fromX + 2 * PAPER, height: y1 + 3 - fromY + 2 * PAPER };
  const cut = new Uint8Array(size.width * size.height).fill(255);
  for (let y = PAPER; y < size.height - PAPER; y++)
    for (let x = PAPER; x < size.width - PAPER; x++)
      cut[y * size.width + x] = at(fromX + x - PAPER, fromY + y - PAPER);
  return { ...size, dots: cut, left: fromX - PAPER, top: fromY - PAPER, from: left, to: right };
}

export const boxOf = ({ bbox }: Pick<RawWord, 'bbox'>): Box => [bbox.x0, bbox.y0, bbox.x1, bbox.y1];
