import {
  placedWords,
  textOfPage,
  type LineChange,
  type PageToRead,
  type PlacedWord,
} from '@pdf-tools/pdf-core';
import { useEffect, useState } from 'preact/hooks';
import type { ToolModel } from '../model.ts';

/** What was read of a page: its words with their places, and its links. */
export interface ReadPage extends PageToRead {
  readonly words: readonly PlacedWord[];
  /** The words as one text, in which "from" of a word counts. */
  readonly written: string;
}

/** Pages whose words are kept at most. More than a view shows, so that going back is quick. */
const MAX_PAGES = 24;

/** The words of the pages near the view, read by the engine when they are wanted. */
export class PageReads {
  readonly #read: ToolModel['reader']['page'];
  /** In the order in which they were last wanted. */
  readonly #known = new Map<number, ReadPage>();
  readonly #coming = new Map<number, Promise<ReadPage | undefined>>();
  /** Pages that the engine could not read the last time. */
  readonly #failed = new Set<number>();
  /** Where a selection begins and ends. Never let go while it lasts. */
  #ends = new Map<number, ReadPage>();
  /** The words of the pages between, which are copied too. */
  readonly #between = new Map<number, string>();
  /** Lines of the file that say something else now. */
  #lines: readonly LineChange[] = [];
  readonly #editions = new Map<number, number>();

  constructor(read: ToolModel['reader']['page']) {
    this.#read = read;
  }

  /** Forgets pages whose lines say something else since the last time, and names them. */
  follow(lines: readonly LineChange[]): readonly number[] {
    const changed = pagesThatDiffer(this.#lines, lines);
    this.#lines = lines;
    for (const page of changed) {
      this.#editions.set(page, this.editionOf(page) + 1);
      this.#known.delete(page);
      this.#ends.delete(page);
      this.#coming.delete(page);
      if (this.#between.delete(page)) void this.#keepBetween(page);
    }
    return changed;
  }

  /** Another number for every time that the words of a page became others. */
  editionOf = (page: number): number => this.#editions.get(page) ?? 0;

  get(page: number): ReadPage | undefined {
    return this.#known.get(page) ?? this.#ends.get(page);
  }

  /** There is nothing to wait for. */
  hasFailed = (page: number): boolean => this.#failed.has(page);

  /** Keeps what a selection needs, and lets go of what the one before it did. */
  async hold(ends: readonly number[], between: readonly number[]): Promise<void> {
    const kept = ends.flatMap((page) => {
      const read = this.get(page);
      return read === undefined ? [] : [[page, read] as const];
    });
    this.#ends = new Map(kept);
    for (const page of this.#between.keys()) {
      if (!between.includes(page)) this.#between.delete(page);
    }
    for (const page of between) {
      if (!this.#between.has(page)) await this.#keepBetween(page);
    }
  }

  async #keepBetween(page: number): Promise<void> {
    const read = await this.load(page);
    if (read !== undefined) this.#between.set(page, read.written);
  }

  /** All words of a page in a selection. Undefined until they are read. */
  held(page: number): string | undefined {
    return this.#between.get(page) ?? this.get(page)?.written;
  }

  load(page: number): Promise<ReadPage | undefined> {
    const known = this.get(page);
    if (known !== undefined) {
      this.#known.delete(page);
      this.#known.set(page, known);
      return Promise.resolve(known);
    }
    const coming = this.#coming.get(page) ?? this.#ask(page);
    this.#coming.set(page, coming);
    return coming;
  }

  async #ask(page: number): Promise<ReadPage | undefined> {
    const edition = this.editionOf(page);
    const found = await this.#read(page, this.#lines);
    // These are the words from before a line was changed.
    if (edition !== this.editionOf(page)) return this.load(page);
    this.#coming.delete(page);
    if (found === undefined) {
      this.#failed.add(page);
      return undefined;
    }
    this.#failed.delete(page);
    const read = { ...found, words: placedWords(found.text), written: textOfPage(found.text) };
    this.#known.set(page, read);
    for (const oldest of this.#known.keys()) {
      if (this.#known.size <= MAX_PAGES) break;
      this.#known.delete(oldest);
    }
    return read;
  }
}

function pagesThatDiffer(
  before: readonly LineChange[],
  now: readonly LineChange[],
): readonly number[] {
  if (before === now) return [];
  const pages = [...new Set([...before, ...now].map(({ page }) => page))];
  const linesOf = (lines: readonly LineChange[], page: number) =>
    lines
      .filter((one) => one.page === page)
      .map(({ line, text }) => `${String(line)} ${text}`)
      .sort()
      .join('\n');
  return pages.filter((page) => linesOf(before, page) !== linesOf(now, page));
}

/** In ms: a page that only flies past while people scroll is not read. */
const READ_AFTER = 80;

/** The words of a page that is there. Undefined until they are read. */
export function useRead(reads: PageReads, page: number): ReadPage | undefined {
  const edition = reads.editionOf(page);
  const [last, setLast] = useState(() => ({ edition, read: reads.get(page) }));
  const read = last.edition === edition ? last.read : undefined;
  useEffect(() => {
    if (read !== undefined) return undefined;
    let isCurrent = true;
    const timer = setTimeout(() => {
      void reads.load(page).then((found) => {
        if (isCurrent) setLast({ edition, read: found });
      });
    }, READ_AFTER);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [reads, page, edition, read]);
  return read;
}
