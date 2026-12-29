import type { PageDifference } from './read/check.ts';

/** Pages that a Word file cannot take whole, counted from 0. */
export interface WordPages {
  /** A picture with hardly any text of its own, as a scan or a cover. Its words stay a picture. */
  readonly scans: readonly number[];
  /** With fields to fill in. */
  readonly forms: readonly number[];
  /** With letters whose font does not say what they are. */
  readonly unreadable: readonly number[];
}

/** What was seen on some pages, before the work. */
export interface WordLook extends WordPages {
  /** How many of them have text to edit. */
  readonly readable: number;
  /** The first page that was not looked at. */
  readonly next: number;
}

/** What came of turning a document into a Word file (docs/tools/pdf-to-word.md). */
export type WordFile =
  | (WordPages & {
      readonly outcome: 'done';
      readonly file: Blob;
      /** Pages with a table whose cells nobody can name. Its rows are text with tabs. */
      readonly tables: readonly number[];
      /** Pages that differ from the PDF, by the check of the finished file. */
      readonly differs: readonly PageDifference[];
    })
  /** No page has text to edit. "pictures": because they are scans. */
  | { readonly outcome: 'nothing'; readonly why: 'pictures' | 'empty' };
