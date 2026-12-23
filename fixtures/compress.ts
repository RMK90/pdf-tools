import { deflateSync } from 'node:zlib';
import * as mupdf from 'mupdf';
import { PdfBuilder } from './builder.ts';

/**
 * Files for the compression tools: pictures at many resolutions and in every kind of colour, made
 * from formulas and a seeded random source, so that every run makes the same bytes.
 */

const IMAGE = '/Type /XObject /Subtype /Image';
const INCH = 72;

/** A small, fixed random source (mulberry32). */
export function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Something like a photograph: soft shapes of colour, light and shade, and grain. Compresses as a
 * photograph does, unlike stripes or noise.
 */
function photo(space: mupdf.ColorSpace, width: number, height: number, seed: number): mupdf.Pixmap {
  const pixmap = new mupdf.Pixmap(space, [0, 0, width, height], false);
  const [pixels, stride, n] = [
    pixmap.getPixels(),
    pixmap.getStride(),
    space.getNumberOfComponents(),
  ];
  const next = random(seed);
  const blobs = Array.from({ length: 6 }, () => ({
    x: next() * width,
    y: next() * height,
    radius: (0.2 + next() * 0.4) * Math.max(width, height),
    colour: Array.from({ length: n }, () => next() * 255),
  }));
  const count = blobs.length;
  // Each weight exp(-2 (dx² + dy²)) is a part for the column times a part for the row, and the
  // light sin(a + b) is sin a cos b + cos a sin b, so both are worked out once per column and row.
  // By column, then by blob, so that a pixel reads its parts side by side.
  const columns = new Float64Array(width * count);
  for (let x = 0; x < width; x++) {
    for (const [index, blob] of blobs.entries()) {
      columns[x * count + index] = Math.exp(-2 * ((x - blob.x) / blob.radius) ** 2);
    }
  }
  const rowParts = new Float64Array(count);
  const across = Float64Array.from({ length: width }, (_, column) => (column / width) * 3);
  const [sinX, cosX] = [across.map(Math.sin), across.map(Math.cos)];
  const colours = Float64Array.from(blobs.flatMap((blob) => blob.colour));
  const weights = new Float64Array(count);
  const row = new Uint8ClampedArray(width * n);
  for (let y = 0; y < height; y++) {
    const down = (y / height) * 2;
    const [sinY, cosY] = [Math.sin(down), Math.cos(down)];
    for (const [index, blob] of blobs.entries()) {
      rowParts[index] = Math.exp(-2 * ((y - blob.y) / blob.radius) ** 2);
    }
    for (let x = 0; x < width; x++) {
      const light = 0.75 + 0.25 * ((sinX[x] ?? 0) * cosY + (cosX[x] ?? 0) * sinY);
      let total = 0;
      for (let index = 0; index < count; index++) {
        const weight = (columns[x * count + index] ?? 0) * (rowParts[index] ?? 0);
        weights[index] = weight;
        total += weight;
      }
      for (let channel = 0; channel < n; channel++) {
        let sum = 0;
        for (let index = 0; index < count; index++) {
          sum += (weights[index] ?? 0) * (colours[index * n + channel] ?? 0);
        }
        row[x * n + channel] = (sum / Math.max(total, 0.001)) * light + (next() - 0.5) * 18;
      }
    }
    pixels.set(row, y * stride);
  }
  return pixmap;
}

/** One such picture in colour, for tests of what a picture goes through. */
export const photoPixmap = (width: number, height: number, seed: number): mupdf.Pixmap =>
  photo(mupdf.ColorSpace.DeviceRGB, width, height, seed);

const spaceName = (space: mupdf.ColorSpace) =>
  space.isCMYK() ? '/DeviceCMYK' : space.isGray() ? '/DeviceGray' : '/DeviceRGB';

/** A JPEG image object. MuPDF only encodes the JPEG data; everything around it is written here. */
function jpegImage(pdf: PdfBuilder, pixmap: mupdf.Pixmap, quality: number) {
  const space = pixmap.getColorSpace() ?? mupdf.ColorSpace.DeviceRGB;
  return pdf.add(
    `${IMAGE} /Width ${String(pixmap.getWidth())} /Height ${String(pixmap.getHeight())} ` +
      `/ColorSpace ${spaceName(space)} /BitsPerComponent 8 /Filter /DCTDecode`,
    new Uint8Array(pixmap.asJPEG(quality)),
  );
}

/** The samples of a pixmap, compressed without loss. */
function flateImage(pdf: PdfBuilder, pixmap: mupdf.Pixmap, entries = '') {
  const [width, height, stride] = [pixmap.getWidth(), pixmap.getHeight(), pixmap.getStride()];
  const n = pixmap.getNumberOfComponents();
  const pixels = pixmap.getPixels();
  const rows = new Uint8Array(width * height * n);
  for (let y = 0; y < height; y++)
    rows.set(pixels.subarray(y * stride, y * stride + width * n), y * width * n);
  const space = pixmap.getColorSpace() ?? mupdf.ColorSpace.DeviceGray;
  return pdf.add(
    `${IMAGE} /Width ${String(width)} /Height ${String(height)} /ColorSpace ${spaceName(space)} ` +
      `/BitsPerComponent 8 /Filter /FlateDecode ${entries}`,
    deflateSync(rows),
  );
}

/** Places an image of the given size in inches, its lower left corner at the given point. */
const place = (name: string, x: number, y: number, inches: readonly [number, number]) =>
  `q ${String(inches[0] * INCH)} 0 0 ${String(inches[1] * INCH)} ${String(x)} ${String(y)} cm /${name} Do Q`;

/** Pixels for a picture shown at the given size and resolution. */
const pixelsFor = (inches: readonly [number, number], dpi: number) =>
  [Math.round(inches[0] * dpi), Math.round(inches[1] * dpi)] as const;

/**
 * Pages of photographs at 400 dots per inch, as a camera or a phone would leave them. About
 * 1.2 MB a page, each photograph its own.
 */
export function photosPdf(pages = 2): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  for (let page = 0; page < pages; page++) {
    const inches = [6, 4] as const;
    const image = jpegImage(
      pdf,
      photo(mupdf.ColorSpace.DeviceRGB, ...pixelsFor(inches, 400), 10 + page),
      92,
    );
    pdf.addPage({ images: `/Im ${image}`, content: place('Im', 80, 400, inches) });
  }
  return pdf.build();
}

/** Photographs made for photoPagesPdf. Each takes a second or two, so pages share them. */
const DISTINCT_PHOTOS = 4;

/**
 * As many pages of photographs as asked, about 1.2 MB each, quick to make at any size. Pages share
 * a few photographs, but a comment in each JPEG makes every page its own picture, which has to be
 * decoded and encoded on its own.
 */
export function photoPagesPdf(pages: number): Uint8Array<ArrayBuffer> {
  const inches = [6, 4] as const;
  const photos = Array.from({ length: Math.min(pages, DISTINCT_PHOTOS) }, (_, index) =>
    photo(mupdf.ColorSpace.DeviceRGB, ...pixelsFor(inches, 400), 10 + index),
  );
  const encoded = photos.map((pixmap) => new Uint8Array(pixmap.asJPEG(92)));
  const pdf = new PdfBuilder();
  for (let page = 0; page < pages; page++) {
    const pixmap = photos[page % photos.length];
    const jpeg = encoded[page % encoded.length];
    if (pixmap === undefined || jpeg === undefined) throw new Error('No photograph');
    const image = pdf.add(
      `${IMAGE} /Width ${String(pixmap.getWidth())} /Height ${String(pixmap.getHeight())} ` +
        '/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',
      withComment(jpeg, `page ${String(page + 1)}`),
    );
    pdf.addPage({ images: `/Im ${image}`, content: place('Im', 80, 400, inches) });
  }
  return pdf.build();
}

/** A JPEG with a comment segment right after its start marker. */
export function withComment(jpeg: Uint8Array, text: string): Uint8Array {
  const comment = new TextEncoder().encode(text);
  const length = comment.length + 2;
  const segment = new Uint8Array([0xff, 0xfe, length >> 8, length & 0xff, ...comment]);
  const result = new Uint8Array(jpeg.length + segment.length);
  result.set(jpeg.subarray(0, 2));
  result.set(segment, 2);
  result.set(jpeg.subarray(2), 2 + segment.length);
  return result;
}

/** Lines of the scanned pages, which are pictures only. */
export const scanLines = (page: number) =>
  Array.from(
    { length: 12 },
    (_, line) => `Scanned colour page ${String(page)} line ${String(line + 1)}`,
  );

/** Two pages that are each a colour picture of a page at 300 dots per inch, as a scanner makes. */
export function colourScanPdf(): Uint8Array<ArrayBuffer> {
  const source = new PdfBuilder();
  for (const page of [1, 2]) source.addPage({ text: scanLines(page) });
  const document = mupdf.Document.openDocument(source.build(), 'application/pdf');
  const pdf = new PdfBuilder();
  for (const page of [0, 1]) {
    const pixmap = document
      .loadPage(page)
      .toPixmap(mupdf.Matrix.scale(300 / INCH, 300 / INCH), mupdf.ColorSpace.DeviceRGB, false);
    // Paper is never quite white.
    pixmap.tint([60, 50, 40], [250, 246, 236]);
    const image = jpegImage(pdf, pixmap, 90);
    pdf.addPage({ images: `/Im ${image}`, content: 'q 595 0 0 842 0 0 cm /Im Do Q' });
  }
  return pdf.build();
}

/** Text that stays text, with a photograph at 400 dots per inch below it. */
export const mixedLines = ['Mixed page line 1', 'Mixed page line 2', 'Mixed page line 3'];

export function mixedPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const inches = [4, 3] as const;
  const image = jpegImage(
    pdf,
    photo(mupdf.ColorSpace.DeviceRGB, ...pixelsFor(inches, 400), 20),
    92,
  );
  // A vector shape, which must stay one.
  const square = '0.1 0.5 0.2 rg 400 80 120 120 re f';
  pdf.addPage({
    text: mixedLines,
    images: `/Im ${image}`,
    content: `${square}\n${place('Im', 80, 300, inches)}`,
  });
  return pdf.build();
}

/** A photograph saved small already: 100 dots per inch and low quality. Nothing is left to gain. */
export function optimisedPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const inches = [4, 3] as const;
  const image = jpegImage(
    pdf,
    photo(mupdf.ColorSpace.DeviceRGB, ...pixelsFor(inches, 100), 30),
    50,
  );
  pdf.addPage({
    text: ['Already small'],
    images: `/Im ${image}`,
    content: place('Im', 80, 400, inches),
  });
  return pdf.build();
}

/**
 * A CMYK photograph, a colour one with a soft mask that fades it out, and a 1-bit picture, all at
 * 300 dots per inch or more.
 */
export function masksPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const inches = [3, 2] as const;
  const [width, height] = pixelsFor(inches, 400);
  const cmyk = jpegImage(pdf, photo(mupdf.ColorSpace.DeviceCMYK, width, height, 40), 92);

  const mask = new mupdf.Pixmap(mupdf.ColorSpace.DeviceGray, [0, 0, width, height], false);
  const maskPixels = mask.getPixels();
  for (let y = 0; y < height; y++)
    maskPixels.fill(255 - Math.round((y / height) * 255), y * width, (y + 1) * width);
  const smask = flateImage(pdf, mask);
  const faded = flateImage(
    pdf,
    photo(mupdf.ColorSpace.DeviceRGB, width, height, 41),
    `/SMask ${smask}`,
  );

  const [bitWidth, bitHeight] = pixelsFor(inches, 600);
  const rowBytes = Math.ceil(bitWidth / 8);
  const bits = new Uint8Array(rowBytes * bitHeight).fill(255);
  for (let y = 0; y < bitHeight; y++) {
    for (let x = 0; x < bitWidth; x++) {
      const at = y * rowBytes + (x >> 3);
      if ((Math.floor(x / 40) + Math.floor(y / 40)) % 2 === 0)
        bits[at] = (bits[at] ?? 0) & ~(0x80 >> (x & 7));
    }
  }
  const bilevel = pdf.add(
    `${IMAGE} /Width ${String(bitWidth)} /Height ${String(bitHeight)} /ColorSpace /DeviceGray ` +
      '/BitsPerComponent 1 /Filter /FlateDecode',
    deflateSync(bits),
  );
  pdf.addPage({
    images: `/Cmyk ${cmyk} /Faded ${faded} /Bits ${bilevel}`,
    content: [
      place('Cmyk', 60, 600, inches),
      place('Faded', 60, 400, inches),
      place('Bits', 60, 150, inches),
    ].join('\n'),
  });
  return pdf.build();
}
