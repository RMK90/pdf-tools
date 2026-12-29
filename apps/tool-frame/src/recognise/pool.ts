import type { RecognisedPage } from '@pdf-tools/reading';
import type { PageToRead } from './read-page.ts';

/** Something that reads one page at a time, away from the page of the browser. */
export interface Reader {
  readonly read: (page: PageToRead) => Promise<RecognisedPage>;
  /** Frees it at once. What it was reading fails. */
  readonly end: () => void;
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
 * Reads pages, as many at a time as there are readers. When it is cancelled or one of them fails, all
 * readers are freed before anything else happens.
 */
export async function readPages(job: PoolJob): Promise<RecognisedPage[]> {
  const { pages, draw, start, size, signal, onPage } = job;
  signal?.throwIfAborted();
  const left = pages.values();
  const read: RecognisedPage[] = [];
  const readers = Array.from({ length: Math.min(size, pages.length) }, start);
  const stopped = Promise.withResolvers<never>();
  const stop = () => {
    stopped.reject(signal?.reason as Error);
  };
  signal?.addEventListener('abort', stop);

  let goesOn = true;
  const isOver = () => !goesOn;
  const work = async (reader: Reader) => {
    // All of them take from the same list.
    for (const number of left) {
      const drawn = await draw(number);
      if (isOver()) return;
      const page = await reader.read(drawn);
      read.push(page);
      if (isOver()) return;
      onPage?.(read.length, pages.length, page);
    }
  };
  try {
    await Promise.race([stopped.promise, Promise.all(readers.map(work))]);
  } finally {
    goesOn = false;
    signal?.removeEventListener('abort', stop);
    for (const reader of readers) reader.end();
  }
  return read.sort((a, b) => a.page - b.page);
}
