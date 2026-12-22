import { crc32, deflateSync } from 'node:zlib';
import * as mupdf from 'mupdf';
import { PdfBuilder } from './builder.ts';

const SIZE = 64;
const range = (length: number) => Array.from({ length }, (_, index) => index);

/** Diagonal stripes, so that a flipped or shifted image is noticed. */
const isStripe = (x: number, y: number) => (x + 2 * y) % 32 < 16;

/** MuPDF only encodes the JPEG data here. Everything around it is written by hand. */
function jpeg(
  space: mupdf.ColorSpace,
  dark: readonly number[],
  light: readonly number[],
): Uint8Array<ArrayBuffer> {
  const pixmap = new mupdf.Pixmap(space, [0, 0, SIZE, SIZE], false);
  const [pixels, stride] = [pixmap.getPixels(), pixmap.getStride()];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      pixels.set(isStripe(x, y) ? dark : light, y * stride + x * dark.length);
    }
  }
  return new Uint8Array(pixmap.asJPEG(90));
}

export const greyJpeg = () => jpeg(mupdf.ColorSpace.DeviceGray, [40], [200]);
export const cmykJpeg = () => jpeg(mupdf.ColorSpace.DeviceCMYK, [220, 20, 0, 10], [0, 60, 200, 0]);

const colour = (x: number, y: number) => (isStripe(x, y) ? [200, 30, 30] : [30, 30, 200]);
/** Opaque at the top, transparent at the bottom. */
const opacity = (y: number) => 255 - y * 2;

/** Compressed samples, row by row. Each row can start with extra bytes. */
function samples(at: (x: number, y: number) => readonly number[], before: readonly number[] = []) {
  const rows = range(SIZE).flatMap((y) => [...before, ...range(SIZE).flatMap((x) => at(x, y))]);
  return deflateSync(Uint8Array.from(rows));
}

/** One block of a PNG file. */
export function pngChunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type), data]);
  const [length, checksum] = [Buffer.alloc(4), Buffer.alloc(4)];
  length.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

export function pngWithAlpha(): Uint8Array<ArrayBuffer> {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(SIZE, 0);
  header.writeUInt32BE(SIZE, 4);
  // Eight bits for each of red, green, blue and alpha.
  header.set([8, 6], 8);
  return new Uint8Array(
    Buffer.concat([
      Buffer.from('89504E470D0A1A0A', 'hex'),
      pngChunk('IHDR', header),
      // Every row starts with its filter type: none.
      pngChunk(
        'IDAT',
        samples((x, y) => [...colour(x, y), opacity(y)], [0]),
      ),
      pngChunk('IEND', new Uint8Array()),
    ]),
  );
}

const IMAGE = '/Type /XObject /Subtype /Image';

/** One page with a grey JPEG, a transparent image, a CMYK JPEG and a 1-bit image, downwards. */
export function imagesPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const image = (entries: string, data: Uint8Array) =>
    pdf.add(`${IMAGE} /Width ${String(SIZE)} /Height ${String(SIZE)} ${entries}`, data);

  const mask = image(
    '/ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode',
    samples((_, y) => [opacity(y)]),
  );
  const images = [
    image('/ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /DCTDecode', greyJpeg()),
    image(
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /SMask ${mask}`,
      samples(colour),
    ),
    image('/ColorSpace /DeviceCMYK /BitsPerComponent 8 /Filter /DCTDecode', cmykJpeg()),
    image(
      '/ColorSpace /DeviceGray /BitsPerComponent 1',
      bitmap(SIZE, SIZE, (x, y) => isStripe(x, y)),
    ),
  ];
  pdf.addPage({
    images: images.map((ref, index) => `/Im${String(index)} ${ref}`).join(' '),
    content: images
      .map(
        (_, index) => `q 200 0 0 120 50 ${String(662 - index * 160)} cm /Im${String(index)} Do Q`,
      )
      .join('\n'),
  });
  return pdf.build();
}

/** One bit per pixel. A set bit is white. */
function bitmap(width: number, height: number, isBlack: (x: number, y: number) => boolean) {
  const rowBytes = Math.ceil(width / 8);
  const bits = new Uint8Array(rowBytes * height).fill(255);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!isBlack(x, y)) continue;
      const at = y * rowBytes + (x >> 3);
      bits[at] = (bits[at] ?? 0) & ~(0x80 >> (x & 7));
    }
  }
  return bits;
}

const scannedLines = (page: number) =>
  range(6).map((line) => `Scan page ${String(page)} line ${String(line + 1)}`);

/** What a reader of the scanned pages would type. */
export const scannedText = (pages: number) =>
  range(pages)
    .flatMap((page) => scannedLines(page + 1))
    .join('\n');

/** Pages that are only a 1-bit picture of text at 150 dots per inch. */
export function scannedPdf(pages: number): Uint8Array<ArrayBuffer> {
  const source = new PdfBuilder();
  for (const page of range(pages)) source.addPage({ text: scannedLines(page + 1) });
  const document = mupdf.Document.openDocument(source.build(), 'application/pdf');

  const pdf = new PdfBuilder();
  const scale = mupdf.Matrix.scale(150 / 72, 150 / 72);
  for (const page of range(pages)) {
    const pixmap = document.loadPage(page).toPixmap(scale, mupdf.ColorSpace.DeviceGray, false);
    const [width, height, stride] = [pixmap.getWidth(), pixmap.getHeight(), pixmap.getStride()];
    const grey = pixmap.getPixels();
    const bits = bitmap(width, height, (x, y) => (grey[y * stride + x] ?? 255) < 128);
    const image = pdf.add(
      `${IMAGE} /Width ${String(width)} /Height ${String(height)} ` +
        '/ColorSpace /DeviceGray /BitsPerComponent 1 /Filter /FlateDecode',
      deflateSync(bits),
    );
    pdf.addPage({ images: `/Im ${image}`, content: 'q 595 0 0 842 0 0 cm /Im Do Q' });
  }
  return pdf.build();
}
