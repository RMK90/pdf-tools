import * as mupdf from 'mupdf';
import { collect, generatePdf } from '../../../fixtures/pdf.ts';
import { find } from './find.ts';

/** How long a look takes, in Node, with a whole page of text on each page. */
for (const pages of [10, 200]) {
  const file = collect(generatePdf({ kind: 'text', pages }));
  const document = mupdf.Document.openDocument(file, 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  const start = performance.now();
  find(document);
  const time = performance.now() - start;
  console.log(`${String(pages)} pages: ${time.toFixed(0)} ms, ${(time / pages).toFixed(1)} a page`);
}
