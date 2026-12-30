/** Names of sheets hold at most this many signs, and none of these. */
const LONGEST = 31;
const FORBIDDEN = /[[\]:*?/\\\p{C}]/gu;

/** Names for the sheets of all tables together, "All tables" and then "All tables (2)". */
export const namesOfAll = (count: number, words: string): string[] =>
  Array.from({ length: count }, (_, at) => {
    const end = at === 0 ? '' : ` (${String(at + 1)})`;
    return `${tidyName(words)
      .slice(0, LONGEST - end.length)
      .trim()}${end}`;
  });

/** An apostrophe at the ends is the only other thing that a name cannot have. */
const tidyName = (words: string) =>
  words
    .replace(FORBIDDEN, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^['\s]+|['\s]+$/g, '');

/**
 * A name for the sheet of each page, "Page 3", and "Page 3 (2)" for the second of the page. "words" are
 * those of the language of the site, with "{page}" where the number stands.
 */
export function namesOf(pages: readonly number[], words: string): string[] {
  const used = new Map<number, number>();
  return pages.map((page) => {
    const nth = (used.get(page) ?? 0) + 1;
    used.set(page, nth);
    const end = nth === 1 ? '' : ` (${String(nth)})`;
    const number = String(page + 1);
    const tidy = tidyName(words);
    const name = tidy.includes('{page}') ? tidy.replace('{page}', number) : `${tidy} ${number}`;
    const room = LONGEST - end.length;
    // A name that is too long would be cut, and its number with it.
    return `${name.length <= room ? name : number}${end}`;
  });
}
