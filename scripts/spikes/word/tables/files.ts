import path from 'node:path';
import { publicFiles, type Sample } from '../files.ts';
import truths from './truth.json' with { type: 'json' };

/**
 * Tables of public Arabic files (S39), read from pictures of their pages by the model that made this
 * study, and not yet checked by a person. No text is kept, only places in points.
 */
export interface TableTruth {
  /** In public-files/arabic-tables/. */
  readonly file: string;
  /** Counted from 1. */
  readonly page: number;
  /** "both": Arabic at the right, English at the left, and the table can be read from either side. */
  readonly direction: string;
  readonly headRows: number;
  /** The edges of the columns, from the left of the page. */
  readonly x: readonly number[];
  readonly y: readonly number[];
  /** Row, column from the right, and how many rows and columns the cell covers. */
  readonly spans: readonly (readonly number[])[];
  /** Rows in which a wide word leaves open what its cell covers. They do not count. */
  readonly unsure?: readonly number[];
}

export const tableTruths = Object.entries(truths as Record<string, TableTruth>);
export const tableSamples: readonly Sample[] = tableTruths.map(([name, { file, page }]) => ({
  name,
  file: path.join(publicFiles, 'arabic-tables', `${file}.pdf`),
  isArabic: true,
  pages: [page],
}));
