import { lookAtLines } from './lines/look.ts';
import { PdfLines } from './lines/pdf-lines.ts';

/** For the tool that changes text of a file. In a worker file of its own, which no other tool loads. */
export const moreLines = { lookAtLines, PdfLines };
export type LinesEngine = typeof moreLines;
