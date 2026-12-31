import type * as mupdf from 'mupdf';
import type { OnProgress } from '../engine.ts';
import { matches } from '../compare/myers.ts';
import { readProperties } from '../properties.ts';
import { itemsOf } from '../redact/walk.ts';
import type { WordsLeft } from './report.ts';

/** Shorter words and numbers are everywhere, and tell nothing by themselves. */
const LEAST = 4;

const alike = (word: string) => word.toLocaleLowerCase('en');
const wordsIn = (text: string): string[] =>
  text
    .normalize('NFKC')
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter((word) => word !== '');

interface Bookmark {
  readonly title: string | undefined;
  readonly down?: readonly Bookmark[] | undefined;
}
const titles = (items: readonly Bookmark[]): string[] =>
  items.flatMap(({ title, down }) => [title ?? '', ...titles(down ?? [])]);

/** The words that a line said before and says no more, as they were written. */
export function wordsGone(from: string, to: string): string[] {
  const [before, after] = [wordsIn(from), wordsIn(to)];
  const stays = new Set(matches(before.map(alike), after.map(alike)).map(([at]) => at));
  return before.filter((word, at) => !stays.has(at) && word.length >= LEAST);
}

/**
 * Where such words still are in the finished file. A person who changes a name in one line may think that
 * the file does not say it any more.
 */
export function wordsLeft(
  document: mupdf.PDFDocument,
  gone: readonly string[],
  onProgress?: OnProgress,
): WordsLeft {
  const wanted = new Map(gone.map((word) => [alike(word), word]));
  const found = new Set<string>();
  const pages: number[] = [];
  let isUnseen = false;
  if (wanted.size === 0) return { words: [], pages, isUnseen };
  const look = (text: string): boolean => {
    const own = wordsIn(text).flatMap((word) => wanted.get(alike(word)) ?? []);
    for (const word of own) found.add(word);
    return own.length > 0;
  };
  const count = document.countPages();
  for (let at = 0; at < count; at++) {
    const page = document.loadPage(at);
    const text = page.toStructuredText('preserve-whitespace');
    try {
      if (look(text.asText())) pages.push(at);
    } finally {
      text.destroy();
      page.destroy();
    }
    for (const note of itemsOf(document.findPage(at).get('Annots')))
      if (['Contents', 'V', 'TU', 'Subj'].some((key) => look(textOf(note.get(key)))))
        isUnseen = true;
    onProgress?.((at + 1) / count);
  }
  const about = [...titles(document.loadOutline() ?? []), ...propertiesOf(document)];
  if (about.filter(look).length > 0) isUnseen = true;
  return { words: [...found], pages, isUnseen };
}

const textOf = (value: mupdf.PDFObject) => (value.isString() ? value.asString() : '');

const propertiesOf = (document: mupdf.PDFDocument): string[] =>
  Object.values(readProperties(document)).filter((value) => typeof value === 'string');
