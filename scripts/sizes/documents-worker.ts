import { parentPort, workerData } from 'node:worker_threads';
import * as mupdf from 'mupdf';
import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import { phonePhotosPdf, scannedColourPdf, typedPdf } from '../../fixtures/everyday.ts';
import { surveyImages } from '../../packages/pdf-core/src/compress/images.ts';
import { bytesOf, type DocumentResult, type DocumentTask, type PagePicture } from './plan.ts';

/** Compresses one document to each of its targets, or makes pictures of pages. */
const makers = { typed: typedPdf, scan: scannedColourPdf, photos: phonePhotosPdf };
const task = workerData as DocumentTask | 'page-pictures';
parentPort?.postMessage(task === 'page-pictures' ? await picturesOfPages() : await sizes(task));

async function sizes({ kind, pages, targets }: DocumentTask): Promise<DocumentResult[]> {
  const engine = createMupdfEngine();
  const bytes = makers[kind](pages);
  const id = engine.open(bytesSource(bytes));
  const results: DocumentResult[] = [];
  for (const target of targets) {
    const { file, reached } = engine.compressToSize(id, { target: bytesOf(target) });
    const dpi = resolutionOf(new Uint8Array(await file.arrayBuffer()));
    results.push({ kind, pages, target, before: bytes.length, after: file.size, reached, dpi });
  }
  engine.close(id);
  return results;
}

/** The lowest resolution at which a page shows a picture. */
function resolutionOf(bytes: Uint8Array): number | null {
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  const found = surveyImages(pdf).flatMap(({ dpi }) => (dpi === undefined ? [] : [dpi]));
  pdf.destroy();
  return found.length === 0 ? null : Math.round(Math.min(...found));
}

async function picturesOfPages(): Promise<PagePicture[]> {
  const engine = createMupdfEngine();
  const results: PagePicture[] = [];
  for (const kind of ['typed', 'scan'] as const) {
    const id = engine.open(bytesSource(makers[kind](1)));
    for (const dpi of [72, 150, 300]) {
      for (const format of ['jpg', 'png'] as const) {
        const blob = engine.renderPicture(id, 0, { format, dpi });
        const image = new mupdf.Image(new Uint8Array(await blob.arrayBuffer()));
        const [width, height] = [image.getWidth(), image.getHeight()];
        image.destroy();
        results.push({ kind, format, dpi, width, height, bytes: blob.size });
      }
    }
    engine.close(id);
  }
  return results;
}
