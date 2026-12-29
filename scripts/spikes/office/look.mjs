import * as mupdf from 'mupdf';
import { readFileSync } from 'node:fs';

/** What a PDF holds, read with MuPDF: pages, text, fonts, pictures. Nothing here is of LibreOffice. */
export function look(file) {
  const document = mupdf.Document.openDocument(readFileSync(file), 'application/pdf');
  const pages = [];
  for (let i = 0; i < document.countPages(); i++) {
    const page = document.loadPage(i);
    const lines = [];
    let images = 0;
    const text = page.toStructuredText('preserve-whitespace,preserve-images');
    let line = '';
    text.walk({
      beginLine: () => (line = ''),
      onChar: (c) => (line += c),
      endLine: () => lines.push(line.trim()),
      onImageBlock: () => images++,
    });
    pages.push({ bounds: page.getBounds().map(Math.round), lines, images });
  }
  const fonts = new Map();
  const pdf = document.asPDF();
  for (let i = 1; i < pdf.countObjects(); i++) {
    const object = pdf.newIndirect(i).resolve();
    if (!object.isDictionary() || String(object.get('Type')) !== '/Font') continue;
    const name = object.get('BaseFont');
    const holder = object.get('DescendantFonts').isArray()
      ? object.get('DescendantFonts', 0)
      : object;
    if (!name.isName()) continue;
    const descriptor = holder.get('FontDescriptor');
    const embedded = ['FontFile', 'FontFile2', 'FontFile3'].some(
      (key) => !descriptor.isNull() && descriptor.isDictionary() && !descriptor.get(key).isNull(),
    );
    fonts.set(name.asName().replace(/^[A-Z]{6}\+/, ''), embedded);
  }
  return { pages, fonts: Object.fromEntries([...fonts].sort()), bytes: readFileSync(file).length };
}

if (import.meta.main) {
  for (const file of process.argv.slice(2)) {
    const { pages, fonts, bytes } = look(file);
    console.log(file, bytes, 'bytes', pages.length, 'pages', JSON.stringify(fonts));
    if (process.env.LINES)
      for (const page of pages.slice(0, 3)) console.log(page.lines.join('\n'), '\n--');
  }
}
