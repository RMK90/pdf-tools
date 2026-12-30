import type { SeeDigits } from './digits.ts';
import { boxOf, cutOut } from './numbers.ts';
import { typedText } from './page.ts';
import type { Grey } from './picture.ts';
import type { RawLine, RawWord } from './tesseract.ts';

const LATIN = /\p{Script=Latin}/u;
/** From 0 to 100, of a word that says by itself that there are Latin letters: a long one, and a short one. */
const [SURE, VERY_SURE] = [70, 85];
/** Beside such a word, and on a page that has several. */
const [BESIDE, ON_SUCH_A_PAGE] = [50, 30];
const SEVERAL = 3;
/** What is written in small letters and is that short: measures, and what stands between two names. */
const SHORT = /^(?:[ckm]?m[²³]?|[km]?g|[cm]?l|k[wW]h?|pH|vs|et|al)$/;
/** From 0 to 1, of each digit. */
const SURE_DIGIT = 0.9;

/**
 * Where the engine cannot read a word or a number of an Arabic page, it sometimes gives Latin letters: "La",
 * "des", "re". They mean nothing, and a gap says more. So Latin letters stay only where something speaks for
 * them: a long word, capitals, digits beside them, or other Latin words. Where the reader of digits sees a
 * number, it is that (docs/tools/recognition.md, "Latin words").
 */
export function withoutScraps(
  lines: readonly RawLine[],
  { picture, slant }: { readonly picture: Grey; readonly slant: number },
  see: SeeDigits,
): readonly RawLine[] {
  const all = lines.flatMap(({ words }) => words);
  if (!all.some(({ text }) => LATIN.test(text))) return lines;
  const isWesternPage =
    all.filter(({ text }) => /^\P{L}*\d\P{L}*$/u.test(text)).length >
    all.filter(({ text }) => /[٠-٩]/.test(text)).length;
  const isSuchAPage = all.filter((word) => lettersIn(word) > 2 && isClear(word)).length >= SEVERAL;

  return lines.flatMap((line) => {
    if (!line.words.some(({ text }) => LATIN.test(text))) return [line];
    const heights = line.words.map(({ bbox }) => bbox.y1 - bbox.y0).toSorted((a, b) => a - b);
    const tall = heights[Math.floor(heights.length / 2)] ?? 0;
    const isBeside = line.words.some((word) => lettersIn(word) > 2 && isClear(word));
    const least = isSuchAPage ? ON_SUCH_A_PAGE : isBeside ? BESIDE : Infinity;
    const words = line.words.flatMap((word): RawWord[] => {
      if (!LATIN.test(word.text) || isClear(word) || word.confidence >= least) return [word];
      if (/^[Il]{2}$/.test(typedText(word.text)) && isWesternPage) return [{ ...word, text: '11' }];
      const others = all.filter((other) => other !== word).map(boxOf);
      const cut = cutOut(picture, slant, boxOf(word), others, 0.4 * tall);
      const { baseline } = line;
      const slope = (baseline.y1 - baseline.y0) / Math.max(1, baseline.x1 - baseline.x0);
      const foot = baseline.y0 + slope * (word.bbox.x0 - baseline.x0) - cut.top;
      const seen = see(cut, { tall, middle: foot - 0.31 * tall });
      const number = seen.map(({ sign }) => sign).join('');
      const isNumber = /^%? ?[٠-٩]{1,4}$/.test(number) && !/^[٠١]$/.test(number);
      if (!isNumber || seen.some(({ sure }) => sure < SURE_DIGIT)) return [];
      return [{ ...word, text: number.replace(/^(%?) ?(.*)$/, '$2$1').replace('%', '٪') }];
    });
    return words.length === 0 ? [] : [{ ...line, words }];
  });
}

const lettersIn = ({ text }: RawWord) => text.match(/\p{Script=Latin}/gu)?.length ?? 0;

/** Whether it is a word by itself, without anything beside it. */
function isClear(word: RawWord): boolean {
  const text = typedText(word.text).replaceAll(/^[^\p{L}\p{Nd}]+|[^\p{L}\p{Nd}]+$/gu, '');
  const { confidence } = word;
  const letters = lettersIn(word);
  if (letters > 3) return confidence >= SURE;
  if (/\d/.test(text) && /[A-Z]/.test(text)) return confidence >= SURE;
  const isCapital = letters > 1 && /^[A-Z.]+$/.test(text) && !/^I+$/.test(text);
  return (isCapital || SHORT.test(text)) && confidence >= VERY_SURE;
}
