import { typedText } from './page.ts';
import type { RawLine } from './tesseract.ts';

/**
 * The first item of a list that goes «ا», «ب», «ج» comes out as ١, since the two are drawn alike. The item
 * after it says which it is.
 */
export function withListLetters(lines: readonly RawLine[]): readonly RawLine[] {
  const firsts = lines.map(({ words: [first] }) => typedText(first?.text ?? ''));
  const letters = new Set<number>();
  let one: number | undefined;
  for (const [at, first] of firsts.entries()) {
    if (/^[١1][-–ـ.)]?$/u.test(first)) one = at;
    else if (/^\(?[٢2][-–ـ.)]?$/u.test(first)) one = undefined;
    else if (/^ب[-–ـ.)]?$/u.test(first) && one !== undefined) {
      letters.add(one);
      one = undefined;
    }
  }
  if (letters.size === 0) return lines;
  return lines.map((line, at) => {
    const [first, ...others] = line.words;
    if (first === undefined || !letters.has(at)) return line;
    const text = typedText(first.text).replace(/[١1]/u, 'ا');
    return { ...line, words: [{ ...first, text }, ...others] };
  });
}
