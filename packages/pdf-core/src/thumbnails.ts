import type { DocumentId } from './engine.ts';

/** A page that the interface would like to show. Lower priorities come first. */
export interface WantedPage {
  readonly page: number;
  readonly priority: number;
}

/** Keeps recent entries while their total size stays under a cap. The oldest used go first. */
export class ByteCache {
  readonly #cap: number;
  // A Map keeps insertion order, so the first entry is the one used longest ago.
  readonly #entries = new Map<string, Uint8Array>();
  #size = 0;

  constructor(capBytes: number) {
    this.#cap = capBytes;
  }

  get size(): number {
    return this.#size;
  }

  has(key: string): boolean {
    return this.#entries.has(key);
  }

  get(key: string): Uint8Array | undefined {
    const value = this.#entries.get(key);
    if (value === undefined) return undefined;
    this.#entries.delete(key);
    this.#entries.set(key, value);
    return value;
  }

  set(key: string, value: Uint8Array): void {
    this.#delete(key);
    if (value.byteLength > this.#cap) return;
    this.#entries.set(key, value);
    this.#size += value.byteLength;
    for (const [oldest] of this.#entries) {
      if (this.#size <= this.#cap) break;
      this.#delete(oldest);
    }
  }

  deleteWhere(isGone: (key: string) => boolean): void {
    for (const key of [...this.#entries.keys()]) if (isGone(key)) this.#delete(key);
  }

  #delete(key: string): void {
    const value = this.#entries.get(key);
    if (value === undefined) return;
    this.#entries.delete(key);
    this.#size -= value.byteLength;
  }
}

/**
 * Which pages to draw next. The interface sends the whole list of pages it would like for a
 * document whenever it scrolls, so pages that scrolled away are dropped before they are drawn.
 */
export class ThumbnailQueue {
  readonly #wanted = new Map<DocumentId, Map<number, number>>();
  /** Pages handed out and still wanted, so that they are not drawn twice. */
  readonly #handedOut = new Map<DocumentId, Set<number>>();

  want(document: DocumentId, pages: readonly WantedPage[]): void {
    const wanted = new Map(pages.map(({ page, priority }) => [page, priority]));
    this.#wanted.set(document, wanted);
    const handedOut = this.#handedOut.get(document);
    if (handedOut === undefined) return;
    for (const page of handedOut) if (!wanted.has(page)) handedOut.delete(page);
  }

  forget(document: DocumentId): void {
    this.#wanted.delete(document);
    this.#handedOut.delete(document);
  }

  next(): { document: DocumentId; page: number } | undefined {
    let best: { document: DocumentId; page: number; priority: number } | undefined;
    for (const [document, wanted] of this.#wanted) {
      for (const [page, priority] of wanted) {
        if (best !== undefined && priority >= best.priority) continue;
        if (this.#handedOut.get(document)?.has(page) === true) continue;
        best = { document, page, priority };
      }
    }
    if (best === undefined) return undefined;
    const { document, page } = best;
    this.skip(document, page);
    return { document, page };
  }

  /** Counts a page as handed out, for as long as it stays wanted. */
  skip(document: DocumentId, page: number): void {
    const handedOut = this.#handedOut.get(document) ?? new Set<number>();
    handedOut.add(page);
    this.#handedOut.set(document, handedOut);
  }
}
