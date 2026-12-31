import type * as mupdf from 'mupdf';
import { readPage, textOf, type Box, type PageText } from '@pdf-tools/reading';
import type { DocumentId } from '../engine.ts';
import type { LineChange } from '../lines/report.ts';
import { namedLettersOf } from '../text/letters.ts';

/** What the editor needs to show a file as a reader does (docs/tools/edit-pdf-reader.md). */

/** A place in the file. */
export interface PageGoal {
  /** From 0. */
  readonly page: number;
  /** How far down, as a share of the height of the page as it shows. */
  readonly share: number;
}

export interface PageLink {
  readonly box: Box;
  /** The address is only ever shown, for people to copy. Nothing opens it. */
  readonly to: PageGoal | { readonly address: string };
}

export interface PageToRead {
  readonly text: PageText;
  readonly links: readonly PageLink[];
}

export interface OutlineEntry {
  readonly title: string;
  /** From 0. */
  readonly level: number;
  /** Undefined for one that only stands above others. */
  readonly to: PageGoal | undefined;
}

export interface TextsFrom {
  /** Of the pages from the one that was asked for on, as "textOf" gives it. */
  readonly texts: readonly string[];
  /** The page to go on with. */
  readonly next: number;
}

/** What a file may make people copy. Scripts, files of the device and programs are never named. */
const SAFE = /^(?:https?:\/\/|mailto:|tel:)/i;
const MAX_ADDRESS = 2000;
/** More than anybody reads. A file can be made to have millions. */
const [MAX_ENTRIES, MAX_TITLE, MAX_LINKS] = [5000, 300, 2000];

export function pageToRead(
  mu: typeof mupdf,
  document: mupdf.PDFDocument,
  index: number,
): PageToRead {
  const page = document.loadPage(index);
  try {
    return { text: readPage(namedLettersOf(mu, page)), links: linksOf(document, page) };
  } finally {
    page.destroy();
  }
}

/** At least one page, and then as many as there is time for, in ms. */
export function textsFrom(
  mu: typeof mupdf,
  document: mupdf.PDFDocument,
  from: number,
  time: number,
  /** Around the work with each page, which can have changed lines then. */
  around: <Result>(page: number, work: () => Result) => Result = (_, work) => work(),
): TextsFrom {
  const until = performance.now() + time;
  const count = document.countPages();
  const texts: string[] = [];
  for (let at = from; at < count; at++) {
    texts.push(around(at, () => textOn(mu, document, at)));
    if (performance.now() >= until) break;
  }
  return { texts, next: from + texts.length };
}

function textOn(mu: typeof mupdf, document: mupdf.PDFDocument, at: number): string {
  const page = document.loadPage(at);
  try {
    return textOf(readPage(namedLettersOf(mu, page)));
  } finally {
    page.destroy();
  }
}

function linksOf(document: mupdf.PDFDocument, page: mupdf.PDFPage): PageLink[] {
  return page
    .getLinks()
    .slice(0, MAX_LINKS)
    .flatMap((link) => {
      try {
        const uri = link.getURI();
        const to = link.isExternal() ? addressIn(uri) : goalOf(document, uri);
        const [left, top, right, bottom] = link.getBounds();
        return to === undefined ? [] : [{ box: [left, top, right, bottom] as const, to }];
      } catch {
        // One broken link does not take the others with it.
        return [];
      } finally {
        link.destroy();
      }
    });
}

function addressIn(uri: string): { readonly address: string } | undefined {
  const address = uri.trim();
  return SAFE.test(address) && address.length <= MAX_ADDRESS ? { address } : undefined;
}

function goalOf(document: mupdf.PDFDocument, uri: string): PageGoal | undefined {
  const { page, y } = document.resolveLinkDestination(uri);
  if (page < 0 || page >= document.countPages()) return undefined;
  if (!Number.isFinite(y) || y <= 0) return { page, share: 0 };
  const target = document.loadPage(page);
  try {
    const [, top, , bottom] = target.getBounds();
    return { page, share: Math.min(1, Math.max(0, (y - top) / (bottom - top))) };
  } finally {
    target.destroy();
  }
}

export function outlineOf(document: mupdf.PDFDocument): OutlineEntry[] {
  const entries: OutlineEntry[] = [];
  type Items = NonNullable<ReturnType<typeof document.loadOutline>>;
  const read = (items: Items, level: number) => {
    for (const { title = '', uri, page, down } of items) {
      if (entries.length >= MAX_ENTRIES) return;
      const isInside = uri !== undefined && page !== undefined && page >= 0;
      const to = isInside ? goalOf(document, uri) : undefined;
      const below = down ?? [];
      if (to === undefined && below.length === 0) continue;
      const shown = title.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE);
      entries.push({ title: shown, level, to });
      read(below, level + 1);
    }
  };
  read(document.loadOutline() ?? [], 0);
  return entries;
}

/** For the editor alone, in builds that have it. */
export const reader = { pageToRead, textsFrom, outlineOf };
export type ReaderEngine = typeof reader;

export interface ReaderCalls {
  /**
   * The words of a page in reading order, with their places, and its links. Lines that were changed say what they
   * will say in the new file. The open one stays as it is.
   */
  readonly pageToRead: (id: DocumentId, index: number, lines?: readonly LineChange[]) => PageToRead;
  readonly textsFrom: (
    id: DocumentId,
    from: number,
    time: number,
    lines?: readonly LineChange[],
  ) => TextsFrom;
  /** The bookmarks as a list, in their order. */
  readonly outline: (id: DocumentId) => readonly OutlineEntry[];
}
