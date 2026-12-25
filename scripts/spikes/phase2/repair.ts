import type * as mupdf from 'mupdf';
import { openPdf } from './open.ts';

/** What the engine cannot open, with what usually stops it removed. */
function* rescues(file: Uint8Array): Generator<Uint8Array> {
  yield file;
  const text = new TextDecoder('latin1');
  // Cut inside an object: back to the last one that is whole.
  const tail = Math.max(0, file.length - 4_000_000);
  const end = text.decode(file.subarray(tail)).lastIndexOf('endobj');
  if (end >= 0) yield file.slice(0, tail + end + 7);
  // The beginning is lost: from the first object that is whole, behind a new header.
  const first = /(?:^|\s)(\d+ \d+ obj\b)/.exec(text.decode(file.subarray(0, 4_000_000)));
  if (first !== null) {
    const header = new TextEncoder().encode('%PDF-1.7\n');
    const rest = file.subarray(first.index);
    const joined = new Uint8Array(header.length + rest.length);
    joined.set(header);
    joined.set(rest, header.length);
    yield joined;
  }
}

/** Pages that are in the file, although its list of pages is lost. */
function rebuildPages(document: mupdf.PDFDocument): void {
  const found: mupdf.PDFObject[] = [];
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    if (object.isDictionary() && object.get('Type').toString() === '/Page') found.push(object);
  }
  if (found.length === 0) return;
  const pages = document.addObject({ Type: 'Pages', Count: found.length });
  const kids = document.newArray();
  for (const page of found) {
    page.put('Parent', pages);
    kids.push(page);
  }
  pages.put('Kids', kids);
  const root = document.addObject({ Type: 'Catalog' });
  root.put('Pages', pages);
  document.getTrailer().put('Root', root);
}

export function repair(file: Uint8Array): { document: mupdf.PDFDocument; wasDamaged: boolean } {
  let failure: unknown;
  let tries = -1;
  for (const candidate of rescues(file)) {
    tries++;
    try {
      let document = openPdf(candidate);
      let wasDamaged = tries > 0 || document.wasRepaired();
      if (document.countPages() === 0) {
        rebuildPages(document);
        wasDamaged = true;
        // Read again, since the engine remembers how many pages there were.
        const buffer = document.saveToBuffer('garbage');
        document.destroy();
        document = openPdf(buffer.asUint8Array().slice());
        if (document.countPages() === 0) throw new Error('No pages left');
      }
      return { document, wasDamaged };
    } catch (error) {
      failure = error;
    }
  }
  throw failure;
}
