import type { DocumentId, RemoteEngine } from '@pdf-tools/pdf-core';
import { hasLostPoint, type RecognisedPage } from '@pdf-tools/reading';
import { readFirst, type Loaded } from '../scan/read-first.ts';

type Rest =
  Parameters<typeof readFirst> extends [Loaded, RemoteEngine, DocumentId, ...infer More]
    ? More
    : never;

/**
 * Reads the scans of a file, and keeps what it read as long as the file is open: whoever wants whole pages after
 * the tables does not wait again. Pages that were not reached the first time are read then.
 */
export function readsOnce(loaded: Loaded) {
  let last: { engine: RemoteEngine; id: DocumentId; pages: readonly RecognisedPage[] } | undefined;
  return async (engine: RemoteEngine, id: DocumentId, ...[onProgress, signals]: Rest) => {
    const known = last?.engine === engine && last.id === id ? last.pages : [];
    const read = await readFirst(loaded, engine, id, onProgress, signals, known);
    last = { engine, id, pages: read.pages };
    return read;
  };
}

/** Of 0 to 1. Below it, the recogniser says itself that it may be wrong. */
const DOUBT = 0.3;

/**
 * The pages with a number that the recogniser was quite unsure of, or that seems to have lost its point. Others
 * can be wrong as well.
 */
export const doubtfulNumbers = (pages: readonly RecognisedPage[]): readonly number[] =>
  pages
    .filter(
      (page) =>
        page.lines.some(({ words }) =>
          words.some(({ text, confidence }) => /\p{Nd}/u.test(text) && confidence < DOUBT),
        ) ||
        (__SCAN_TABLES__ && hasLostPoint(page)),
    )
    .map(({ page }) => page);
