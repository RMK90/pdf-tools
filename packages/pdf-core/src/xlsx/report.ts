import type { WordPages } from '../docx/report.ts';
import type { PageDifference } from './read/check.ts';

/** Pages as numbers, counted from 0. An Excel file has nothing of scans, forms and pages nobody can read. */
export interface ExcelPages extends WordPages {
  /** With at least one table that becomes a sheet. */
  readonly tables: readonly number[];
  /** With something that looked like a table, whose cells nobody can name. */
  readonly unsure: readonly number[];
}

/** What was found on the pages that were read so far. */
export interface ExcelLook extends ExcelPages {
  /** How many of them have text. */
  readonly readable: number;
  /** How many pages were read. */
  readonly looked: number;
  readonly isDone: boolean;
}

export interface ExcelWish {
  /** A sheet for each table, or one for each page with all of its lines as rows. */
  readonly what: 'tables' | 'rows';
  /** The name of a sheet in the language of the site, with "{page}" where the number stands. */
  readonly name: string;
  /** The name of one sheet for all tables, below each other. Without it, each has its own. */
  readonly together?: string | undefined;
}

/** What came of turning a document into an Excel file (docs/tools/pdf-to-excel.md). */
export type ExcelFile =
  | (ExcelPages & {
      readonly outcome: 'done';
      readonly file: Blob;
      readonly sheets: number;
      /** How many cells are numbers or dates that Excel can count with. */
      readonly numbers: number;
      /** Pages with a number such as "1,234" of which only the rest of the file says what its sign is. */
      readonly byFile: readonly number[];
      /** Pages whose sheets differ from the PDF, by the check of the finished file. */
      readonly differs: readonly PageDifference[];
    })
  /** "tables": there is text, but no table. "pictures": there are only scans. */
  | { readonly outcome: 'nothing'; readonly why: 'tables' | 'pictures' | 'empty' };
