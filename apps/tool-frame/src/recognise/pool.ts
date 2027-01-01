import type { RecognisedPage } from '@pdf-tools/reading';
import type { PageToRead } from './read-page.ts';

/** Something that reads one page at a time, away from the page of the browser. */
export interface Reader {
  /**
   * "mostTime" is asked again and again, in milliseconds. A page that needs more is given up with
   * "PageTakesTooLong", and the reader is gone with it.
   */
  readonly read: (page: PageToRead, mostTime?: () => number) => Promise<RecognisedPage>;
  /** Frees it at once. What it was reading fails. */
  readonly end: () => void;
}

/** Only this page is lost. A new reader can go on with the others. */
export class PageTakesTooLong extends Error {
  override readonly name = 'PageTakesTooLong';
}

const MINUTE = 60_000;
/** A page with much on it takes some times as long as the others of its file, and never so many. */
const TIMES_THE_OTHERS = 30;

/**
 * How long a page may take, from how long others took on this device. It is the last resort: pages that would
 * take for ever are known before by their specks ("read-page.ts"), and waiting is better than to give up one
 * that would have been read.
 */
export function mostTime(took: readonly number[]): number {
  const middle = took.toSorted((a, b) => a - b)[Math.floor(took.length / 2)];
  if (middle === undefined) return 10 * MINUTE;
  return Math.min(10 * MINUTE, Math.max(2 * MINUTE, TIMES_THE_OTHERS * middle));
}

export interface Device {
  readonly processors: number;
  /** In gigabytes. Only some browsers say it. */
  readonly memory?: number | undefined;
  readonly isPhone: boolean;
}

/**
 * How many readers work side by side. Each takes a processor of its own and about 150 MB, and the PDF
 * engine and the browser want something too.
 */
export function poolSize({ processors, memory = 8, isPhone }: Device): number {
  if (isPhone) return 1;
  return Math.max(1, Math.min(6, Math.floor(processors / 2), Math.floor(memory / 2)));
}

export interface PoolJob {
  /** Counted from 0, in order. */
  readonly pages: readonly number[];
  /** Draws a page. Called when a reader is free for it, so that few pages are in memory at a time. */
  readonly draw: (page: number) => Promise<PageToRead>;
  readonly start: () => Reader;
  readonly size: number;
  readonly signal?: AbortSignal | undefined;
  /** After every page, in the order in which they are done. Who cancels can keep what was handed over. */
  readonly onPage?: ((done: number, total: number, page: RecognisedPage) => void) | undefined;
}

/**
 * Reads pages, as many at a time as there are readers. A page that takes too long comes back with nothing but
 * that, and a new reader takes the place of the one that was lost with it. When the work is cancelled or a
 * reader fails, all are freed before anything else happens.
 */
export async function readPages(job: PoolJob): Promise<RecognisedPage[]> {
  const { pages, draw, start, size, signal, onPage } = job;
  signal?.throwIfAborted();
  const left = pages.values();
  const read: RecognisedPage[] = [];
  const took: number[] = [];
  const readers = new Set<Reader>();
  const started = () => {
    const reader = start();
    readers.add(reader);
    return reader;
  };
  const stopped = Promise.withResolvers<never>();
  const stop = () => {
    stopped.reject(signal?.reason as Error);
  };
  signal?.addEventListener('abort', stop);

  let goesOn = true;
  const isOver = () => !goesOn;
  const work = async (first: Reader) => {
    let reader: Reader | undefined = first;
    // All of them take from the same list.
    for (const number of left) {
      const drawn = await draw(number);
      if (isOver()) return;
      reader ??= started();
      const began = performance.now();
      let page: RecognisedPage;
      try {
        page = await reader.read(drawn, () => mostTime(took));
        took.push(performance.now() - began);
      } catch (error) {
        if (!(error instanceof PageTakesTooLong)) throw error;
        reader.end();
        readers.delete(reader);
        reader = undefined;
        page = givenUp(drawn);
      }
      read.push(page);
      if (isOver()) return;
      onPage?.(read.length, pages.length, page);
    }
  };
  try {
    await Promise.race([
      stopped.promise,
      Promise.all(Array.from({ length: Math.min(size, pages.length) }, started).map(work)),
    ]);
  } finally {
    goesOn = false;
    signal?.removeEventListener('abort', stop);
    for (const reader of readers) reader.end();
  }
  return read.sort((a, b) => a.page - b.page);
}

const givenUp = ({ page, size: [width, height] }: PageToRead): RecognisedPage => ({
  ...{ page, width, height },
  slant: 0,
  direction: 'ltr',
  lines: [],
  unread: 1,
  nothing: 'given-up',
});
