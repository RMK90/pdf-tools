import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { PdfBuilder } from '../../fixtures/builder.ts';
import { fontFiles } from '../../packages/pdf-core/src/text/font-files.ts';
import { FontSheet } from '../../packages/pdf-core/src/text/font-sheet.ts';
import { loadFonts, type TextFonts } from '../../packages/pdf-core/src/text/fonts.ts';
import { shapeText, type TextStyle } from '../../packages/pdf-core/src/text/shape.ts';
import { directionOf, wrapText } from '../../packages/pdf-core/src/text/wrap.ts';
import type { Block, Scan, TestDocument } from './documents.ts';

/** A4, in points. */
const [WIDTH, HEIGHT] = [595, 842];
const MARGIN = 64;
const COLUMN_GAP = 32;
const TEXT_SIZE = 13;
const HEADING_SIZE = 19;
const ROW_HEIGHT = 30;

/** Draws a document on one page, with real text or, when it has a scan, as a picture only. */
export function drawDocument(document: TestDocument): Uint8Array<ArrayBuffer> {
  const digital = drawText(document);
  return document.scan === undefined ? digital : scanned(digital, document.scan, document.id);
}

function drawText({ blocks, direction }: TestDocument): Uint8Array<ArrayBuffer> {
  const fonts = loadFonts(() => ({
    arabic: readFileSync(fontFiles.arabic),
    latin: readFileSync(fontFiles.latin),
  }));
  const pdf = new mupdf.PDFDocument();
  try {
    const page = new PageOfText(new FontSheet(pdf, fonts), fonts, direction);
    for (const block of blocks) page.add(block);
    const { content, sheet } = page.finish();
    const resources = pdf.newDictionary();
    resources.put('Font', sheet.dictionary());
    pdf.insertPage(-1, pdf.addPage([0, 0, WIDTH, HEIGHT], 0, resources, content));
    // Nothing is packed, so that there is something to gain when a site compresses the file.
    return new Uint8Array(pdf.saveToBuffer('').asUint8Array());
  } finally {
    pdf.destroy();
  }
}

/** Fills a page from the top down. */
class PageOfText {
  readonly #sheet: FontSheet;
  readonly #fonts: TextFonts;
  readonly #direction: 'rtl' | 'ltr';
  readonly #content: string[] = [];
  #top = HEIGHT - MARGIN;

  constructor(sheet: FontSheet, fonts: TextFonts, direction: 'rtl' | 'ltr') {
    this.#sheet = sheet;
    this.#fonts = fonts;
    this.#direction = direction;
  }

  add(block: Block): void {
    const [left, width] = [MARGIN, WIDTH - 2 * MARGIN];
    if (block.type === 'heading') this.#paragraph(block.text, left, width, HEADING_SIZE);
    else if (block.type === 'text') this.#paragraph(block.text, left, width);
    else if (block.type === 'columns') this.#columns(block.columns, left, width);
    else this.#table(block.rows, left, width);
  }

  finish(): { readonly content: string; readonly sheet: FontSheet } {
    this.#sheet.finish();
    return { content: this.#content.join('\n'), sheet: this.#sheet };
  }

  #paragraph(text: string, left: number, width: number, size = TEXT_SIZE): void {
    const direction = directionOf(text);
    const style: TextStyle = { size, direction, align: 'start' };
    const lines = wrapText(text, width, (line) => shapeText(this.#fonts, line, style).width);
    for (const line of lines) {
      const shaped = shapeText(this.#fonts, line, style);
      this.#top -= shaped.height;
      if (this.#top < MARGIN) throw new Error('The text does not fit on the page');
      const x = direction === 'rtl' ? left + width - shaped.width : left;
      this.#place(this.#sheet.draw(shaped, size), x, this.#top);
    }
    this.#top -= size * 0.8;
  }

  #columns(columns: readonly (readonly string[])[], left: number, width: number): void {
    const each = (width - COLUMN_GAP) / 2;
    const start = this.#top;
    const ends = columns.map((paragraphs, index) => {
      this.#top = start;
      const isOnTheLeft = (index === 0) === (this.#direction === 'ltr');
      for (const text of paragraphs) {
        this.#paragraph(text, isOnTheLeft ? left : left + each + COLUMN_GAP, each);
      }
      return this.#top;
    });
    this.#top = Math.min(...ends);
  }

  #table(rows: readonly (readonly string[])[], left: number, width: number): void {
    const count = rows[0]?.length ?? 1;
    const cell = width / count;
    for (const row of rows) {
      const bottom = this.#top - ROW_HEIGHT;
      row.forEach((text, index) => {
        const x = left + cell * (this.#direction === 'rtl' ? count - 1 - index : index);
        this.#content.push(
          `0.7 w ${String(x)} ${String(bottom)} ${String(cell)} ${String(ROW_HEIGHT)} re S`,
        );
        const shaped = shapeText(this.#fonts, text, {
          size: TEXT_SIZE,
          direction: directionOf(text),
          align: 'start',
        });
        if (shaped.width > cell - 8) throw new Error(`"${text}" does not fit into its cell`);
        const y = bottom + (ROW_HEIGHT - shaped.height) / 2;
        this.#place(this.#sheet.draw(shaped, TEXT_SIZE), x + (cell - shaped.width) / 2, y);
      });
      this.#top = bottom;
    }
    this.#top -= TEXT_SIZE;
  }

  #place(drawing: string, x: number, y: number): void {
    this.#content.push(`q 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} cm ${drawing} Q`);
  }
}

/** Off-white, as paper is. */
const PAPER = 240;
const QUALITY = 80;

/** The page as a scanner sees it: a grey picture, a little turned, with grain. */
function scanned(pdf: Uint8Array, { dpi, skew, noise }: Scan, seed: string) {
  const document = mupdf.Document.openDocument(pdf, 'application/pdf');
  try {
    const turned = mupdf.Matrix.concat(
      mupdf.Matrix.scale(dpi / 72, dpi / 72),
      mupdf.Matrix.rotate(skew),
    );
    const picture = document.loadPage(0).toPixmap(turned, mupdf.ColorSpace.DeviceGray, false);
    const pixels = picture.getPixels();
    const random = randomFrom(seed);
    for (let at = 0; at < pixels.length; at++) {
      // The sum of three is close to how grain is spread.
      const grain = (random() + random() + random() - 1.5) * 2 * noise;
      pixels[at] = Math.max(
        0,
        Math.min(255, 30 + ((pixels[at] ?? 255) / 255) * (PAPER - 30) + grain),
      );
    }
    const [width, height] = [picture.getWidth(), picture.getHeight()];
    const builder = new PdfBuilder();
    const image = builder.add(
      `/Type /XObject /Subtype /Image /Width ${String(width)} /Height ${String(height)} ` +
        '/ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /DCTDecode',
      new Uint8Array(picture.asJPEG(QUALITY)),
    );
    const size = [width, height].map((side) => ((side * 72) / dpi).toFixed(2));
    builder.addPage({
      mediaBox: [0, 0, ...size.map(Number)],
      images: `/Im ${image}`,
      content: `q ${size[0] ?? ''} 0 0 ${size[1] ?? ''} 0 0 cm /Im Do Q`,
    });
    return builder.build();
  } finally {
    document.destroy();
  }
}

/** The same numbers for the same seed, so that everyone gets the same files (mulberry32). */
function randomFrom(seed: string): () => number {
  let state = Array.from(seed).reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) | 0, 7);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}
