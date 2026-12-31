import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { loadFonts, type TextFonts } from '../../../packages/pdf-core/src/text/fonts.ts';
import { fontFiles } from '../../../packages/pdf-core/src/text/font-files.ts';
import { FontSheet, number } from '../../../packages/pdf-core/src/text/font-sheet.ts';
import type { ShapedText } from '../../../packages/pdf-core/src/text/shape.ts';

/** What the study of a document builder writes its trial pages with (docs/studies/builder.md). */
export const A4 = [595, 842] as const;

export const ourFonts = (): TextFonts =>
  loadFonts(() => ({
    arabic: readFileSync(fontFiles.arabic),
    latin: readFileSync(fontFiles.latin),
    arabicBold: readFileSync(fontFiles.arabicBold),
    latinBold: readFileSync(fontFiles.latinBold),
  }));

/** Something on a page. Places count from its top left corner, in points. */
export type Mark =
  | { readonly shaped: ShapedText; readonly size: number; readonly x: number; readonly y: number }
  | {
      readonly box: readonly [x: number, y: number, width: number, height: number];
      readonly grey: number;
    };

/** A PDF of these pages, with the fonts and the order of letters that our tools write today. */
export function writePages(pages: readonly (readonly Mark[])[], fonts: TextFonts): Uint8Array {
  const document = new mupdf.PDFDocument();
  try {
    const sheet = new FontSheet(document, fonts);
    const contents = pages.map((marks) => marks.map((mark) => operators(mark, sheet)).join('\n'));
    const resources = document.addObject({ Font: sheet.dictionary() });
    for (const content of contents)
      document.insertPage(-1, document.addPage([0, 0, ...A4], 0, resources, content));
    sheet.finish();
    return document.saveToBuffer('compress,garbage=deduplicate,objstms').asUint8Array().slice();
  } finally {
    document.destroy();
  }
}

function operators(mark: Mark, sheet: FontSheet): string {
  if ('box' in mark) {
    const [x, y, width, height] = mark.box;
    return `${number(mark.grey)} g ${[x, A4[1] - y - height, width, height].map(number).join(' ')} re f 0 g`;
  }
  const { shaped, size, x, y } = mark;
  const down = A4[1] - y - shaped.height;
  return `q 1 0 0 1 ${number(x)} ${number(down)} cm ${sheet.draw(shaped, size)} Q`;
}

export function pictureOf(file: Uint8Array, page: number, scale = 1.5): Uint8Array {
  const document = mupdf.Document.openDocument(file, 'application/pdf');
  try {
    return document
      .loadPage(page)
      .toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB)
      .asPNG()
      .slice();
  } finally {
    document.destroy();
  }
}
