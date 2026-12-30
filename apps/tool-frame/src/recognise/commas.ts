import type { SeeDigits } from './digits.ts';
import { boxOf, cutOut, type Cut } from './numbers.ts';
import { typedText } from './page.ts';
import type { Grey } from './picture.ts';
import type { RawLine, RawWord } from './tesseract.ts';

/** From 0 to 1, of a comma in place of another sign, and in place of a letter or a digit. */
const [SURE, VERY_SURE] = [0.5, 0.85];
const BEYOND_DOUBT = 0.9;
/** How wide a comma is at most, in heights of the line, and how wide one that is no ء. */
const [WIDEST, NARROW] = [0.35, 0.23];
const INK = 140;

/**
 * The Arabic data has no «،». It gives «؛» for it, a full stop, «»», «ء» or ",", and where one stands by itself
 * also 6, + or a letter. So what ends a word of an Arabic line is looked at once more, and so is a single narrow
 * sign: «؛» is of two parts, one above the other, and the reader of digits knows a comma (docs/tools/recognition.md, "Commas").
 */
export function withArabicCommas(
  lines: readonly RawLine[],
  { picture, slant }: { readonly picture: Grey; readonly slant: number },
  see: SeeDigits,
): readonly RawLine[] {
  const all = lines.flatMap(({ words }) => words);
  return lines.map((line) => {
    if (line.isLtr) return line;
    const { baseline } = line;
    const tall = middleOf(line.words.map(({ bbox }) => bbox.y1 - bbox.y0));
    const slope = (baseline.y1 - baseline.y0) / Math.max(1, baseline.x1 - baseline.x0);

    const withComma = (word: RawWord): RawWord => {
      const text = typedText(word.text);
      const isAlone = Array.from(text).length < 3 && word.bbox.x1 - word.bbox.x0 < WIDEST * tall;
      const [, start = '', end = ''] = isAlone
        ? ['', '', text]
        : (/^(.*?[^.:؛,»«*+])([؛.,»«*+]+|ء)$/u.exec(text) ?? []);
      if (end === '') return word;
      const others = all.filter((other) => other !== word).map(boxOf);
      const { x0, y0, x1, y1 } = word.bbox;
      const onPage = baseline.y0 + slope * (x0 - baseline.x0);
      // The box around a sign by itself can be too low to hold it.
      const top = start === '' ? Math.min(y0, Math.round(onPage - 0.7 * tall)) : y0;
      const bottom = start === '' ? Math.max(y1, Math.round(onPage + 0.2 * tall)) : y1;
      const cut = cutOut(picture, slant, [x0, top, x1, bottom], others);
      const last = signAtLeft(cut);
      const comma = { ...word, text: `${start}،` };
      if (end === '؛' && !isAlone)
        return last.parts === 1 && last.wide < 0.45 * tall ? comma : word;
      const foot = onPage - cut.top;
      const [first, ...more] = see(cut, { tall, middle: foot - 0.31 * tall });
      if (first?.sign !== ',' || (isAlone && more.length > 0)) return word;
      const isLikely = first.sure >= (/[\p{L}\p{Nd}]/u.test(end) ? VERY_SURE : SURE);
      // Many words end in ء after a long vowel, and in small print it looks like a comma.
      const mayBeLetter = /[اويى]ء$/u.test(text);
      const isBeyondDoubt = first.sure >= BEYOND_DOUBT && last.wide < NARROW * tall;
      if (mayBeLetter) return isBeyondDoubt ? comma : word;
      return isLikely && last.wide < WIDEST * tall ? comma : word;
    };
    const words = line.words.map(withComma);
    return words.every((word, at) => word === line.words[at]) ? line : { ...line, words };
  });
}

/** What stands by itself at the left end of a word: how wide it is, and of how many parts. */
function signAtLeft({ width, height, dots, from, left }: Cut): { wide: number; parts: number } {
  const hasInk = (x: number, y: number) => (dots[y * width + x] ?? 255) < INK;
  const rows = Array.from({ length: height }, (_, y) => y);
  const isInked = (x: number) => rows.some((y) => hasInk(x, y));
  let start = from - left;
  while (start < width && !isInked(start)) start++;
  let end = start;
  while (end < width && isInked(end)) end++;
  const filled = rows.map((y) => {
    for (let x = start; x < end; x++) if (hasInk(x, y)) return true;
    return false;
  });
  const parts = filled.filter((is, y) => is && filled[y - 1] !== true).length;
  return { wide: end - start, parts };
}

const middleOf = (values: readonly number[]): number =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;
