import type { DocumentId, RemoteEngine } from '@pdf-tools/pdf-core';
import { isGivenUp, isHardToRead, type RecognisedPage } from '@pdf-tools/reading';
import type { ReadForWord } from '@pdf-tools/ui';
import type { Recogniser } from '../recognise/index.ts';
import type { Signals } from '../workspace.ts';

/** Writing the file and checking it follow. */
const SHARE_OF_READING = 0.9;

export type Loaded = () => {
  readonly languages: readonly string[];
  readonly recogniser: Recogniser;
};
type OnProgress = (
  share: number,
  pages?: { readonly done: number; readonly total: number },
) => void;

interface ReadFirst {
  /** In the order of the file. */
  readonly pages: readonly RecognisedPage[];
  /** Undefined if no page had to be read. */
  readonly reading: ReadForWord | undefined;
  /** Of the whole work, what is done by now. */
  readonly share: number;
}

/**
 * Reads the pages without text from their images, before a file is made of them. Whoever stops it gets what
 * was read. "known" are pages that were read already.
 */
export async function readFirst(
  loaded: Loaded,
  engine: RemoteEngine,
  id: DocumentId,
  onProgress: OnProgress,
  { stop, cancelled }: Signals,
  known: readonly RecognisedPage[] = [],
): Promise<ReadFirst> {
  const states = await engine.textOnPages(id);
  const all = states.flatMap((state, page) => (state === 'none' || state === 'few' ? [page] : []));
  if (all.length === 0) return { pages: [], reading: undefined, share: 0 };
  const pages = [...known];
  const wanted = all.filter((page) => !known.some((one) => one.page === page));
  const { languages, recogniser } = loaded();
  if (wanted.length > 0) {
    onProgress(0, { done: 0, total: wanted.length });
    try {
      await recogniser.read(engine, id, {
        pages: wanted,
        signal: AbortSignal.any([stop, cancelled]),
        onPage: (done, total, page) => {
          pages.push(page);
          onProgress((done / total) * SHARE_OF_READING, { done, total });
        },
      });
    } catch (error) {
      // Whoever stopped it wants what there is.
      if (cancelled.aborted || !stop.aborted) throw error;
    }
  }
  pages.sort((one, other) => one.page - other.page);
  onProgress(SHARE_OF_READING);
  return { pages, reading: { languages, ...whatBecameOf(all, pages) }, share: SHARE_OF_READING };
}

function whatBecameOf(wanted: readonly number[], pages: readonly RecognisedPage[]) {
  const numbersOf = (some: readonly RecognisedPage[]) => some.map(({ page }) => page);
  const givenUp = numbersOf(pages.filter(isGivenUp));
  const unread = numbersOf(pages.filter((page) => isHardToRead(page) && !isGivenUp(page)));
  const empty = numbersOf(pages.filter(({ lines }) => lines.length === 0));
  return {
    read: numbersOf(pages.filter(({ lines }) => lines.length > 0)),
    unread,
    // One that lies on its side has words, only none that could be read.
    withoutWords: empty.filter((page) => !unread.includes(page) && !givenUp.includes(page)),
    givenUp,
    notReached: wanted.filter((page) => !pages.some((one) => one.page === page)),
  };
}
