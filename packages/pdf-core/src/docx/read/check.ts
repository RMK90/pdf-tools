import type { LeftOut } from '@pdf-tools/reading';
import { strFromU8 } from 'fflate';
import { aroundPages, type Around } from './around.ts';
import { readPagesIn, type ReadParagraph } from './pages.ts';
import { plain } from './plain.ts';
import { faultsIn, tablesInDocument, type PagePieces } from './tables.ts';
import { xmlIn, xmlInFile, type XmlFiles } from './unzip.ts';

/** A page of the PDF, for the check. */
export interface PageToCheck {
  /** Everything that stands on the page, what was left out too. */
  readonly text: string;
  readonly leftOut: readonly LeftOut[];
  /** Where everything stands. Without it, no table is counted. */
  readonly pieces?: PagePieces | undefined;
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
  /** Rows and texts of a table on the page that its table does not have, or that it has as one. */
  readonly tables: number;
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
  const tables = tablesInDocument(strFromU8(files['word/document.xml'] ?? new Uint8Array()));
  const around = aroundPages(files);
  return pages.flatMap((given, page) => {
    const own = tables.get(page) ?? [];
    const paragraphs = read.get(page) ?? [];
    const labels = paragraphs.flatMap(({ label }) => label?.text ?? []);
    const found = {
      ...compare(given, [...paragraphs, ...asParagraphs(around.get(page))]),
      tables: given.pieces === undefined ? 0 : sumOf(faultsIn(own, given.pieces, labels)),
    };
    return sumOf(found) === 0 ? [] : [{ page, ...found }];
  });
}

const sumOf = (counts: object): number =>
  Object.values(counts).reduce<number>((sum, count) => sum + Number(count), 0);

/** The number of a page is one that Word counts, as that of an item. */
const asParagraphs = (around: Around | undefined): ReadParagraph[] =>
  around === undefined
    ? []
    : [
        { text: around.text },
        ...around.numbers.map((text) => ({ text: '', label: { text, isNumber: true } })),
      ];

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
