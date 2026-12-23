import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fontFiles } from '@pdf-tools/pdf-core/node';
import * as mupdf from 'mupdf';
import { PdfBuilder } from './builder.ts';
import { random, withComment } from './compress.ts';

/**
 * Files as people have them: photographs of a phone, scans in colour, and typed documents. The
 * pages for an exact size say what such files come to, so these have to behave like real ones.
 *
 * Real pictures hold as much detail at every scale. A picture that is smooth, or that is noise,
 * shrinks far more when it loses pixels. So these are made of shapes that cover each other, with as
 * much room for the small ones as for the large ones ("dead leaves"), which is known to have the
 * statistics of photographs. See docs/tools/measured-sizes.md.
 */

/** Longest and shortest side of a photograph of 12 megapixels, the usual size of phones. */
export const PHONE_PHOTO = [4032, 3024] as const;

export type Subject =
  /** Much to see everywhere: a street, a tree, a crowd. */
  | 'busy'
  /** Large calm parts: a portrait, a sky, a wall. */
  | 'calm';

const subjects = {
  busy: { smallest: 3, contrast: 60, layers: 11 },
  calm: { smallest: 3, contrast: 34, layers: 4 },
} as const satisfies Record<Subject, object>;

export function phonePhoto(
  subject: Subject,
  seed: number,
  [width, height]: readonly [number, number] = PHONE_PHOTO,
): mupdf.Pixmap {
  const { smallest, contrast, layers } = subjects[subject];
  const next = random(seed);
  const largest = Math.max(width, height) / 3;
  const scene = new Float32Array(width * height * 3).fill(128);

  // As many shapes of each size as give every size the same room, "layers" thick in all.
  const count = Math.round(
    (layers * width * height * (1 / smallest ** 2 - 1 / largest ** 2)) /
      (2 * Math.PI * Math.log(largest / smallest)),
  );
  const [fromInverse, toInverse] = [1 / largest ** 2, 1 / smallest ** 2];
  for (let shape = 0; shape < count; shape++) {
    // The first ones are large, so that no part is left empty.
    const radius =
      shape < 60 ? largest : 1 / Math.sqrt(fromInverse + next() * (toInverse - fromInverse));
    const [centreX, centreY] = [next() * width, next() * height];
    const light = 128 + (next() + next() - 1) * contrast * 1.6;
    const [red, blue] = [(next() - 0.5) * contrast * 0.6, (next() - 0.5) * contrast * 0.6];
    const [slopeX, slopeY] = [(next() - 0.5) * contrast, (next() - 0.5) * contrast];
    const top = Math.max(0, Math.ceil(centreY - radius));
    const bottom = Math.min(height - 1, Math.floor(centreY + radius));
    for (let y = top; y <= bottom; y++) {
      const half = Math.sqrt(radius * radius - (y - centreY) ** 2);
      const left = Math.max(0, Math.ceil(centreX - half));
      const right = Math.min(width - 1, Math.floor(centreX + half));
      let value = light + ((y - centreY) / radius) * slopeY + ((left - centreX) / radius) * slopeX;
      const step = slopeX / radius;
      for (let at = (y * width + left) * 3, end = (y * width + right) * 3; at <= end; at += 3) {
        scene[at] = value + red;
        scene[at + 1] = value;
        scene[at + 2] = value + blue;
        value += step;
      }
    }
  }

  // The lens softens edges a little, and the sensor adds grain.
  const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, width, height], false);
  const [pixels, stride] = [pixmap.getPixels(), pixmap.getStride()];
  const row = new Uint8ClampedArray(width * 3);
  for (let y = 0; y < height; y++) {
    const [above, here, below] = [Math.max(0, y - 1), y, Math.min(height - 1, y + 1)].map(
      (line) => line * width * 3,
    ) as [number, number, number];
    for (let x = 0; x < width; x++) {
      const grain = (next() - 0.5) * 6;
      const [before, after] = [Math.max(0, x - 1) * 3, Math.min(width - 1, x + 1) * 3];
      for (let channel = 0; channel < 3; channel++) {
        const at = (line: number, column: number) => scene[line + column + channel] ?? 0;
        row[x * 3 + channel] =
          (4 * at(here, x * 3) +
            2 * (at(above, x * 3) + at(below, x * 3) + at(here, before) + at(here, after)) +
            at(above, before) +
            at(above, after) +
            at(below, before) +
            at(below, after)) /
            16 +
          grain;
      }
    }
    pixels.set(row, y * stride);
  }
  return pixmap;
}

const A4 = [595, 842] as const;
const LINES = 46;

/** Made-up words of the lengths of real ones. A few return often, and most are rare. */
function writer(seed: number): (letters: number) => string {
  const next = random(seed);
  const letters = 'eeeeeetttttaaaaoooooiiiinnnnsssshhhrrrdddlllcuumwfgypbvk';
  const letter = () => letters[Math.floor(next() * letters.length)] ?? 'e';
  const words = Array.from({ length: 1500 }, () =>
    Array.from({ length: 1 + Math.floor(next() * 5 + next() * 6) }, letter).join(''),
  );
  return (length) => {
    let line = '';
    while (line.length < length) line += `${words[Math.floor(words.length * next() ** 3)] ?? ''} `;
    return line.trimEnd();
  };
}

/** Full pages of text in two fonts that the file brings along, as word processors save them. */
export function typedPdf(pages: number, seed = 1): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const write = writer(seed);
  const fonts = [fontFiles.latin, fontFiles.arabic].map((path, index) => {
    const file = readFileSync(path);
    const data = pdf.add(`/Length1 ${String(file.length)} /Filter /FlateDecode`, deflateSync(file));
    const name = `/Typed${String(index)}`;
    const font = new mupdf.Font(name, file);
    const widths = Array.from({ length: 95 }, (_, at) =>
      Math.round(font.advanceGlyph(font.encodeCharacter(32 + at)) * 1000),
    );
    const descriptor = pdf.add(
      `<< /Type /FontDescriptor /FontName ${name} /Flags 32 /FontBBox [-500 -300 1500 1100] ` +
        `/ItalicAngle 0 /Ascent 1000 /Descent -300 /CapHeight 700 /StemV 80 /FontFile2 ${data} >>`,
    );
    return pdf.add(
      `<< /Type /Font /Subtype /TrueType /BaseFont ${name} /Encoding /WinAnsiEncoding ` +
        `/FirstChar 32 /LastChar 126 /Widths [${widths.join(' ')}] /FontDescriptor ${descriptor} >>`,
    );
  });
  const [heading, body] = [fonts[1] ?? '', fonts[0] ?? ''];
  const kids = Array.from({ length: pages }, () => {
    const lines = Array.from({ length: LINES }, () => `(${write(82)}) Tj T*`).join('\n');
    const text = `BT /H 16 Tf 56 780 Td (${write(30)}) Tj /B 10.5 Tf 15 TL 0 -30 Td ${lines} ET`;
    const contents = pdf.add('/Filter /FlateDecode', deflateSync(Buffer.from(text)));
    return pdf.add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.join(' ')}] /Contents ${contents} ` +
        `/Resources << /Font << /H ${heading} /B ${body} >> >> >>`,
    );
  });
  pdf.setPages(kids);
  // Only the letters that are used, as word processors do.
  const document = mupdf.Document.openDocument(pdf.build(), 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  document.subsetFonts();
  const bytes = document.saveToBuffer('garbage=compact,compress').asUint8Array().slice();
  document.destroy();
  return new Uint8Array(bytes);
}

const JPEG =
  '/Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode';

/**
 * Each page is one picture that fills it. Making a picture takes a while, so pages share a few, but
 * a comment in each file makes it a picture of its own, which has to be compressed on its own.
 */
function picturePages(
  pages: number,
  pictures: readonly mupdf.Pixmap[],
  quality: number,
): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const files = pictures.map((pixmap) => {
    const [width, height] = [pixmap.getWidth(), pixmap.getHeight()];
    const jpeg = pixmap.asJPEG(quality).slice();
    pixmap.destroy();
    return { width, height, jpeg };
  });
  for (let page = 0; page < pages; page++) {
    const file = files[page % files.length];
    if (file === undefined) throw new Error('No picture');
    const { width, height, jpeg } = file;
    const image = pdf.add(
      `${JPEG} /Width ${String(width)} /Height ${String(height)}`,
      withComment(jpeg, `page ${String(page + 1)}`),
    );
    const [across, down] = [A4[0], (A4[0] * height) / width];
    pdf.addPage({
      images: `/Im ${image}`,
      content: `q ${String(across)} 0 0 ${String(down)} 0 ${String((A4[1] - down) / 2)} cm /Im Do Q`,
    });
  }
  return pdf.build();
}

const SCAN_DPI = 300;
/** Pictures made for a document, however many pages it has. */
const DISTINCT = 2;

/** Pages of text from a scanner, in colour at 300 dots per inch, with the grain of paper. */
export function scannedColourPdf(pages: number): Uint8Array<ArrayBuffer> {
  const typed = mupdf.Document.openDocument(typedPdf(DISTINCT, 2), 'application/pdf');
  const scans = Array.from({ length: Math.min(pages, DISTINCT) }, (_, page) => {
    const next = random(100 + page);
    const scale = mupdf.Matrix.scale(SCAN_DPI / 72, SCAN_DPI / 72);
    const pixmap = typed.loadPage(page).toPixmap(scale, mupdf.ColorSpace.DeviceRGB, false);
    const pixels = pixmap.getPixels();
    for (let at = 0; at < pixels.length; at += 3) {
      const grain = (next() + next() - 1) * 5;
      // Ink is never quite black, and paper never quite white.
      for (const [channel, paper] of [246, 243, 234].entries())
        pixels[at + channel] = 45 + ((pixels[at + channel] ?? 0) / 255) * (paper - 45) + grain;
    }
    return pixmap;
  });
  return picturePages(pages, scans, 85);
}

/** A photograph of a phone on each page, half of them busy and half calm. */
export function phonePhotosPdf(pages: number): Uint8Array<ArrayBuffer> {
  const photos = (['busy', 'calm'] as const).slice(0, pages).map((kind) => phonePhoto(kind, 200));
  return picturePages(pages, photos, 92);
}
