/**
 * The search of the home page. Everything happens in the page: texts are prepared while building,
 * and what someone types is compared with them on the device.
 */

/** Makes one form of what people type in several ways and do not tell apart when they search. */
function plain(text: string): string {
  return (
    text
      // Takes letters apart, so that the next line drops accents, diacritics and the hamza on a letter.
      .normalize('NFKD')
      .replace(/[\p{M}\u0640]/gu, '')
      .replaceAll('\u0671', '\u0627')
      .replaceAll('\u0649', '\u064a')
      .replaceAll('\u0629', '\u0647')
      .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
      // Kilobyte and megabyte are typed as one word, as two, or without "byte" (D-076).
      .replace(/(كيلو|ميجا) ?بايت(?!\p{L})/gu, '$1بايت')
      .replace(/(?<!\p{L})(كيلو|ميجا)(?!\p{L})/gu, '$1بايت')
  );
}

/** The texts of a tool as one line, in the form that "matches" compares. */
export function searchable(texts: readonly string[]): string {
  return texts.map(plain).filter(Boolean).join(' ');
}

/** Whether every word that was typed is in the texts of a tool. */
export function matches(text: string, query: string): boolean {
  return plain(query)
    .replace(/(\d)(?=\p{L})/gu, '$1 ')
    .split(' ')
    .every((word) => text.includes(word) || text.includes(withoutArticle(word)));
}

/** "the pages" and "and the pages" are one word in Arabic, and find "pages". */
function withoutArticle(word: string): string {
  const bare = word.replace(/^[\u0648\u0641\u0628\u0643]?\u0627\u0644/, '');
  return bare.length > 1 ? bare : word;
}
