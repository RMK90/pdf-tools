import { FileMarks } from './annotate/in-file/marks.ts';
import { lookAtLines } from './lines/look.ts';
import { PdfLines } from './lines/pdf-lines.ts';
import { addPageCopies } from './page-copies.ts';

/** For the tool that changes text, marks and pages of a file. In a worker file of its own, which no other tool loads. */
export const moreLines = { addPageCopies, FileMarks, lookAtLines, PdfLines };
export type LinesEngine = typeof moreLines;
