import { placedWords, textOfPage, type PageToRead, type PlacedWord } from '@pdf-tools/pdf-core';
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
  /** Where a selection begins and ends. Never let go while it lasts. */
  #ends = new Map<number, ReadPage>();
  /** The words of the pages between, which are copied too. */
  readonly #between = new Map<number, string>();

  constructor(read: ToolModel['reader']['page']) {
    this.#read = read;
  }

  get(page: number): ReadPage | undefined {
    return this.#known.get(page) ?? this.#ends.get(page);
  }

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
      if (this.#between.has(page)) continue;
      const read = await this.load(page);
      if (read !== undefined) this.#between.set(page, read.written);
    }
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
    const found = await this.#read(page);
    this.#coming.delete(page);
    if (found === undefined) return undefined;
    const read = { ...found, words: placedWords(found.text), written: textOfPage(found.text) };
    this.#known.set(page, read);
    for (const oldest of this.#known.keys()) {
      if (this.#known.size <= MAX_PAGES) break;
      this.#known.delete(oldest);
    }
    return read;
  }
}

/** In ms: a page that only flies past while people scroll is not read. */
const READ_AFTER = 80;

/** The words of a page that is there. Undefined until they are read. */
export function useRead(reads: PageReads, page: number): ReadPage | undefined {
  const [read, setRead] = useState(() => reads.get(page));
  useEffect(() => {
    if (read !== undefined) return undefined;
    let isCurrent = true;
    const timer = setTimeout(() => {
      void reads.load(page).then((found) => {
        if (isCurrent) setRead(found);
      });
    }, READ_AFTER);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [reads, page, read]);
  return read;
}
