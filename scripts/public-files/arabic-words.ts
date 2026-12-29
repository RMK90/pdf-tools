/** Without vowel marks, stretching signs and marks for the direction. */
const plainOf = (text: string) =>
  text
    .normalize('NFKC')
    .replace(/[\u0640\u00AD\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    // What PDFium gives for a hyphen at the end of a line.
    .replaceAll('\u0002', '')
    .normalize('NFD')
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .normalize('NFC')
    .replaceAll('ی', 'ي')
    .replaceAll('ھ', 'ه');

/** As people compare words. */
export const wordsIn = (text: string): string[] =>
  plainOf(text).match(/[\p{L}\p{N}\p{M}]+(?:[.,][0-9]+)*/gu) ?? [];

/**
 * The second count, beside words: numbers, each with its signs (%, / and -) in the order they are read, and
 * such signs that stand alone. A number whose parts changed places is wrong here, and right as words.
 */
export const numbersIn = (text: string): string[] =>
  plainOf(text)
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replaceAll('٪', '%')
    .match(/(?:[%/-]|\p{Nd}+(?:[.,٫٬]\p{Nd}+)*)+/gu) ?? [];

const countsOf = (words: readonly string[]) => {
  const counts = new Map<string, number>();
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  return counts;
};
interface Right {
  readonly right: number;
  readonly missing: string[];
}

/** How many of these words stand in a text, and which do not. */
export const rightWords = (words: readonly string[], text: string): Right =>
  rightOf(words, wordsIn(text));
export const rightNumbers = (numbers: readonly string[], text: string): Right =>
  rightOf(numbers, numbersIn(text));

function rightOf(words: readonly string[], given: readonly string[]): Right {
  const found = countsOf(given);
  const missing: string[] = [];
  let right = 0;
  for (const [word, often] of countsOf(words)) {
    right += Math.min(often, found.get(word) ?? 0);
    if (!found.has(word)) missing.push(word);
  }
  return { right, missing };
}
