import type { TextsFrom } from '@pdf-tools/pdf-core';
import { countIn, foldQuery, foldText } from './search.ts';

/** Looking through all pages of a file (docs/tools/edit-pdf-reader.md, "Search"). */

export interface Hits {
  /** How many each page has, for the pages that have any. */
  readonly counts: ReadonlyMap<number, number>;
  readonly isDone: boolean;
  /** Whether any page so far has text at all. A scan has none. */
  readonly hasText: boolean;
}

export interface Hit {
  readonly page: number;
  /** Which of those on its page. */
  readonly at: number;
}

/** Letters of text that are kept, for the next word that is looked for: far more than most files have. */
const MAX_LETTERS = 20_000_000;
/** In ms: how long it works before the browser gets a turn. */
const SLICE = 12;

export class FileSearch {
  readonly #read: (from: number) => Promise<TextsFrom | undefined>;
  readonly #known = new Map<number, string>();
  #letters = 0;
  /** Another number after every time that pages were forgotten. */
  #edition = 0;

  constructor(read: (from: number) => Promise<TextsFrom | undefined>) {
    this.#read = read;
  }

  /** Lines of these pages say something else now. */
  forget(pages: readonly number[]): void {
    if (pages.length === 0) return;
    this.#edition++;
    for (const page of pages) {
      this.#letters -= this.#known.get(page)?.length ?? 0;
      this.#known.delete(page);
    }
  }

  /** Tells what it has after every part. Begins at the page that is open. */
  async run(
    query: string,
    { from, total }: { readonly from: number; readonly total: number },
    signal: AbortSignal,
    onHits: (hits: Hits) => void,
  ): Promise<void> {
    const wanted = foldQuery(query);
    const counts = new Map<number, number>();
    let hasText = false;
    const look = (page: number, text: string) => {
      const count = countIn(text, wanted);
      if (count > 0) counts.set(page, count);
      hasText ||= text.trim() !== '';
    };
    const say = (isDone: boolean) => {
      if (!signal.aborted) onHits({ counts: new Map(counts), isDone, hasText });
    };
    for (const [start, end] of [
      [from, total],
      [0, from],
    ] as const) {
      let page = start;
      let since = performance.now();
      while (page < end) {
        const known = this.#known.get(page);
        if (known !== undefined) {
          look(page++, known);
          if (performance.now() - since < SLICE) continue;
          say(false);
          await new Promise((resolve) => setTimeout(resolve));
        } else {
          const edition = this.#edition;
          const found = await this.#read(page);
          // These may be the words from before a line was changed. Whoever changed it looks again.
          if (edition !== this.#edition) return;
          // The file is gone, or cannot be read.
          if (found === undefined || found.texts.length === 0) return;
          for (const text of found.texts) {
            const folded = foldText(text);
            this.#keep(page, folded);
            if (page < end) look(page, folded);
            page++;
          }
          say(false);
        }
        if (signal.aborted) return;
        since = performance.now();
      }
    }
    say(true);
  }

  #keep(page: number, folded: string): void {
    if (this.#known.has(page) || this.#letters + folded.length > MAX_LETTERS) return;
    this.#known.set(page, folded);
    this.#letters += folded.length;
  }
}

/** The next place or the one before, round the whole file. Without one, the first from a page on. */
export function stepHit(
  order: readonly number[],
  counts: ReadonlyMap<number, number>,
  now: Hit | undefined,
  by: 1 | -1,
  from = order[0] ?? 0,
): Hit | undefined {
  const count = (page: number) => counts.get(page) ?? 0;
  if (now !== undefined && now.at + by >= 0 && now.at + by < count(now.page)) {
    return { page: now.page, at: now.at + by };
  }
  const start = order.indexOf(now?.page ?? from);
  // Without one now, the page itself comes first, and otherwise last.
  for (let step = now === undefined ? 0 : 1; step <= order.length; step++) {
    const page = order[(((start + by * step) % order.length) + order.length) % order.length];
    if (page !== undefined && count(page) > 0) return { page, at: by > 0 ? 0 : count(page) - 1 };
  }
  return undefined;
}

/** Which one it is, from 1, and how many there are. */
export function numberOf(
  order: readonly number[],
  counts: ReadonlyMap<number, number>,
  now: Hit | undefined,
): { readonly at: number; readonly count: number } {
  let [at, count] = [0, 0];
  for (const page of order) {
    if (page === now?.page) at = count + now.at + 1;
    count += counts.get(page) ?? 0;
  }
  return { at, count };
}
