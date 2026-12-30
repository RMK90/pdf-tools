import type { LeftOut } from '@pdf-tools/reading';
import { aroundPages, type Around } from './around.ts';
import { readPagesIn, type ReadParagraph } from './pages.ts';
import { xmlIn, xmlInFile, type XmlFiles } from './unzip.ts';

/** A page of the PDF, for the check. */
export interface PageToCheck {
  /** Everything that stands on the page, what was left out too. */
  readonly text: string;
  readonly leftOut: readonly LeftOut[];
}

/** How a page of the Word file differs from the PDF. Numbers alone, so that nothing quotes the document. */
export interface PageDifference {
  /** Counted from 0. */
  readonly page: number;
  /** Letters and digits of the PDF that the Word file does not have. */
  readonly missing: number;
  /** Letters and digits of the Word file that the PDF does not have, or not as often. */
  readonly added: number;
  /** Items of lists before which Word will write another number than the page. */
  readonly wrongNumbers: number;
}

/**
 * Opens a finished Word file and holds the letters and digits of every page against the PDF. Gives the
 * pages that differ, and an empty list if none does. The order of the text it does not check.
 */
export const checkDocx = (bytes: Uint8Array, pages: readonly PageToCheck[]): PageDifference[] =>
  differencesIn(xmlIn(bytes), pages);

/** The same of a file whose pictures are not in memory. */
export const checkDocxFile = async (
  file: Blob,
  pages: readonly PageToCheck[],
): Promise<PageDifference[]> => differencesIn(await xmlInFile(file), pages);

function differencesIn(files: XmlFiles, pages: readonly PageToCheck[]): PageDifference[] {
  const read = readPagesIn(files);
  const around = aroundPages(files);
  return pages.flatMap((given, page) => {
    const found = compare(given, [...(read.get(page) ?? []), ...asParagraphs(around.get(page))]);
    return found.missing + found.added + found.wrongNumbers === 0 ? [] : [{ page, ...found }];
  });
}

/** The number of a page is one that Word counts, as that of an item. */
const asParagraphs = (around: Around | undefined): ReadParagraph[] =>
  around === undefined
    ? []
    : [
        { text: around.text },
        ...around.numbers.map((text) => ({ text: '', label: { text, isNumber: true } })),
      ];

/**
 * Letters that say the same: fonts have one shape for the yeh, the kaf and the heh of several languages,
 * and our reader writes the Arabic one where a text is Arabic. Digits stay as they are.
 */
const SAME: Readonly<Record<string, string>> = {
  ی: 'ي',
  ى: 'ي',
  ک: 'ك',
  ھ: 'ه',
  ہ: 'ه',
  ە: 'ه',
};
/** Vowel marks and the sign that stretches a word are no letters. Shapes and joined letters are. */
export const plain = (text: string): string =>
  text
    .normalize('NFKC')
    .replace(/\p{M}|\p{Cf}|\u0640/gu, '')
    .replace(/[یىکھہە]/g, (letter) => SAME[letter] ?? letter)
    .replace(/[۰-۹]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 0x90));

export class Tally {
  readonly #counts = new Map<string, number>();

  add(text: string, times: 1 | -1 = 1): this {
    for (const [letter] of plain(text).matchAll(/[\p{L}\p{N}]/gu))
      this.#counts.set(letter, (this.#counts.get(letter) ?? 0) + times);
    return this;
  }

  get(letter: string): number {
    return this.#counts.get(letter) ?? 0;
  }

  /** How many are too few, and how many too many. */
  sums(): { missing: number; added: number } {
    const all = [...this.#counts.values()];
    return {
      missing: all.reduce((sum, count) => sum + Math.max(0, -count), 0),
      added: all.reduce((sum, count) => sum + Math.max(0, count), 0),
    };
  }
}

const EASTERN = '٠١٢٣٤٥٦٧٨٩';
const western = (text: string) => text.replace(/[٠-٩]/g, (digit) => String(EASTERN.indexOf(digit)));
const wordsIn = (text: string) => western(plain(text)).match(/[\p{L}\p{N}]+/gu) ?? [];

function compare({ text, leftOut }: PageToCheck, paragraphs: readonly ReadParagraph[]) {
  /** What the Word file has, less what the page has. */
  const tally = new Tally().add(text, -1);
  for (const part of leftOut) tally.add(part.text);
  for (const paragraph of paragraphs) tally.add(paragraph.text).add(paragraph.label?.text ?? '');

  const labels = paragraphs.filter(({ label }) => label?.isNumber === true);
  // Word has no lists that count ١ ٢ ٣. It counts 1 2 3, and its settings say which digits it shows.
  for (const { label } of labels)
    for (const digit of (label?.text ?? '').match(/\d/g) ?? []) {
      const eastern = EASTERN[Number(digit)] ?? digit;
      if (tally.get(digit) > 0 && tally.get(eastern) < 0) tally.add(digit, -1).add(eastern);
    }

  const words = wordsIn(text);
  let wrongNumbers = 0;
  for (const { label, text: item } of labels) {
    const own = wordsIn(label?.text ?? '');
    const shown = numberBefore(words, wordsIn(item).slice(0, 4), own);
    if (shown === undefined) continue;
    const isTooMany = (word: string) => Array.from(word).some((letter) => tally.get(letter) > 0);
    if (!own.some(isTooMany)) continue;
    wrongNumbers++;
    for (const letter of own.join('')) if (tally.get(letter) > 0) tally.add(letter, -1);
    for (const letter of shown)
      for (const one of [letter, EASTERN[Number(letter)] ?? letter])
        if (tally.get(one) < 0) {
          tally.add(one);
          break;
        }
  }
  return { ...tally.sums(), wrongNumbers };
}

/** What the page has before the text of an item, if it is a number, and nowhere the one that Word counts. */
function numberBefore(
  words: readonly string[],
  item: readonly string[],
  own: readonly string[],
): string | undefined {
  if (item.length === 0 || own.length === 0) return undefined;
  let shown: string | undefined;
  for (let at = 1; at + item.length <= words.length; at++) {
    if (item.some((word, more) => words[at + more] !== word)) continue;
    const before = words.slice(Math.max(0, at - own.length), at);
    if (own.length === before.length && own.every((word, each) => word === before[each]))
      return undefined;
    const last = before.at(-1) ?? '';
    if (/^\p{N}+$/u.test(last) || last.length <= 5) shown ??= before.join('');
  }
  return shown;
}
