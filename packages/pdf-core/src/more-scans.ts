import { scannedTables } from '@pdf-tools/reading';

/** For the tables of scanned pages. With "moreText" in one worker file, in builds with a page for them. */
export const moreScans = { scannedTables };
export type ScansEngine = typeof moreScans;
