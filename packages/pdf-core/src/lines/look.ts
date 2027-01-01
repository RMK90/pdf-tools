import type * as mupdf from 'mupdf';
import type { OnProgress } from '../engine.ts';
import { looksAlike } from './check.ts';
import { wordsGone, wordsLeft } from './elsewhere.ts';
import type { PdfLines } from './pdf-lines.ts';
import type { DrawnCopy, LooksAtLines, PromisedPage } from './report.ts';

/**
 * Reads a finished file, which was opened again for it. The new lines have to stand in it, and no old ones. Where
 * no page was moved, it also has to look like the copy that it was made of: that one was compared with
 * the file before anything else was added to it.
 */
export function lookAtLines(
  mu: typeof mupdf,
  lines: PdfLines,
  finished: mupdf.PDFDocument,
  pages: readonly PromisedPage[],
  drawn: (Omit<DrawnCopy, 'document'> & { readonly document: mupdf.PDFDocument }) | undefined,
  onProgress?: OnProgress,
): LooksAtLines {
  const isAsPromised =
    lines.isAsPromised(finished, pages, drawn?.document, drawn?.mayLack) &&
    (drawn === undefined ||
      drawn.isMoved ||
      pages.every(({ page, from }) => {
        const [before, after] = [drawn.document.loadPage(from), finished.loadPage(page)];
        try {
          return looksAlike(mu, before, after);
        } finally {
          before.destroy();
          after.destroy();
        }
      }));
  if (!isAsPromised) return { isAsPromised, left: { words: [], pages: [], isUnseen: false } };
  const gone = pages.flatMap(({ changes }) =>
    changes.flatMap((change) => wordsGone(lines.textOf(change), change.text)),
  );
  return { isAsPromised, left: wordsLeft(finished, gone, onProgress) };
}
