import { typedText } from './page.ts';
import type { RawLine } from './tesseract.ts';

/** A page prints one kind of digits if it has so many numbers in it for each in the other kind. */
const MOSTLY = 2;
const FEWEST = 3;

/**
 * A page prints ٠ to ٩ or 0 to 9, seldom both. A single number in the other kind was misread: its digits keep
 * their worth and get the shape of the others. Where 0 to 9 stand, ٠ alone was a dot and ١ alone a stroke.
 */
export function withOneKind(lines: readonly RawLine[]): readonly RawLine[] {
  const numbers = lines
    .filter(({ isLtr }) => !isLtr)
    .flatMap(({ words }) => words.map(({ text }) => typedText(text)))
    .filter((text) => !/\p{Script=Latin}/u.test(text));
  const eastern = numbers.filter((text) => /[٢-٩]/.test(text)).length;
  const western = numbers.filter((text) => /[0-9]/.test(text)).length;
  const isEastern = eastern >= Math.max(FEWEST, MOSTLY * western);
  const isWestern = western >= Math.max(FEWEST, MOSTLY * eastern);
  if (!isEastern && !isWestern) return lines;

  return lines.flatMap((line) => {
    if (line.isLtr) return [line];
    const words = line.words.flatMap((word) => {
      const text = typedText(word.text);
      if (isWestern) return /^[٠١]$/.test(text) ? [] : [word];
      if (!/[0-9]/.test(text) || /\p{Script=Latin}/u.test(text)) return [word];
      const own = text.replaceAll(/[0-9]/g, (digit) => String.fromCharCode(0x660 + Number(digit)));
      return [{ ...word, text: own }];
    });
    return words.length === 0 ? [] : [{ ...line, words }];
  });
}
