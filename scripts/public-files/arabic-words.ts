/** As people compare words: without vowel marks, stretching signs and marks for the direction. */
export const wordsIn = (text: string): string[] => {
  const plain = text
    .normalize('NFKC')
    .replace(/[\u0640\u00AD\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    // What PDFium gives for a hyphen at the end of a line.
    .replaceAll('\u0002', '')
    .normalize('NFD')
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .normalize('NFC')
    .replaceAll('ی', 'ي')
    .replaceAll('ھ', 'ه');
  return plain.match(/[\p{L}\p{N}\p{M}]+(?:[.,][0-9]+)*/gu) ?? [];
};

const countsOf = (words: readonly string[]) => {
  const counts = new Map<string, number>();
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  return counts;
};
/** How many of these words stand in a text, and which do not. */
export function rightWords(
  words: readonly string[],
  text: string,
): { right: number; missing: string[] } {
  const found = countsOf(wordsIn(text));
  const missing: string[] = [];
  let right = 0;
  for (const [word, often] of countsOf(words)) {
    right += Math.min(often, found.get(word) ?? 0);
    if (!found.has(word)) missing.push(word);
  }
  return { right, missing };
}
