import { FileMarks } from './annotate/in-file/marks.ts';
import { lookAtLines } from './lines/look.ts';
import { PdfLines } from './lines/pdf-lines.ts';

/** For the tool that changes text and marks of a file. In a worker file of its own, which no other tool loads. */
export const moreLines = { FileMarks, lookAtLines, PdfLines };
export type LinesEngine = typeof moreLines;
