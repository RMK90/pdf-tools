import * as mupdf from 'mupdf';

export function openPdf(file: Uint8Array): mupdf.PDFDocument {
  const document = mupdf.Document.openDocument(file.slice(), 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  return document;
}
