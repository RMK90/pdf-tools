import * as mupdf from 'mupdf';
import { ownImage } from '../own-image.ts';
import { targetSize, type ImageUse } from './images.ts';
import { SCAN_FLOOR, type ImageStep } from './presets.ts';

/**
 * Decoded pictures, kept between the passes of compress-to-size up to a size, so that each is
 * decoded once. The oldest go first.
 */
export class DecodedImages {
  readonly #limit: number;
  readonly #kept = new Map<number, mupdf.Pixmap>();
  #bytes = 0;

  constructor(limit: number) {
    this.#limit = limit;
  }

  get(pdf: mupdf.PDFDocument, object: number): mupdf.Pixmap {
    const kept = this.#kept.get(object);
    if (kept !== undefined) {
      this.#kept.delete(object);
      this.#kept.set(object, kept);
      return kept;
    }
    // Decoded as stored: without its soft mask, and with its Decode array applied.
    const image = ownImage(pdf, pdf.newIndirect(object));
    const pixmap = image.toPixmap();
    image.destroy();
    const size = pixmap.getStride() * pixmap.getHeight();
    if (size > this.#limit) return pixmap;
    this.#kept.set(object, pixmap);
    this.#bytes += size;
    for (const [oldest, old] of this.#kept) {
      if (this.#bytes <= this.#limit) break;
      this.#kept.delete(oldest);
      this.#bytes -= old.getStride() * old.getHeight();
      old.destroy();
    }
    return pixmap;
  }

  /** Whether the pixmap is kept here, and so must not be destroyed by its user. */
  has(pixmap: mupdf.Pixmap): boolean {
    return [...this.#kept.values()].includes(pixmap);
  }

  clear(): void {
    for (const pixmap of this.#kept.values()) pixmap.destroy();
    this.#kept.clear();
    this.#bytes = 0;
  }
}

export interface RewriteOptions {
  readonly step: ImageStep | null;
  readonly grayscale: boolean;
  readonly decoded: DecodedImages;
  readonly keepScans?: boolean;
  readonly onImage?: (done: number, total: number) => void;
}

/**
 * Brings the pictures of a document down to a step, in place. A picture keeps its old data when
 * the new would not be smaller, unless it is to turn grey. Gives the fewest pixels per inch that a scan of
 * a whole page was brought down to, if any was.
 */
export function rewriteImages(
  pdf: mupdf.PDFDocument,
  uses: readonly ImageUse[],
  { step: asked, grayscale, decoded, keepScans = false, onImage }: RewriteOptions,
): number | undefined {
  let scanDpi: number | undefined;
  for (const [index, use] of uses.entries()) {
    onImage?.(index, uses.length);
    const isHeld = keepScans && use.isScan && asked !== null && asked.dpi < SCAN_FLOOR.dpi;
    const step = isHeld ? SCAN_FLOOR : asked;
    const [width, height] = targetSize(use, step);
    const isSmaller = width < use.width || height < use.height;
    if (step === null && !grayscale) continue;
    if (use.dpi === undefined && !grayscale) continue;

    const source = decoded.get(pdf, use.object);
    const space = grayscale ? mupdf.ColorSpace.DeviceGray : source.getColorSpace();
    if (space === null) continue;
    const quality = step?.quality ?? 90;
    const pixmap = drawn(source, space, width, height);
    const jpeg = pixmap.asJPEG(quality);
    pixmap.destroy();
    if (!decoded.has(source)) source.destroy();
    // The engine keeps up to 256 MB of pictures that it has drawn, and none of them is drawn again.
    mupdf.emptyStore();
    if (jpeg.length >= use.rawLength && !grayscale) continue;

    const object = pdf.newIndirect(use.object);
    object.put('Width', width);
    object.put('Height', height);
    object.put('BitsPerComponent', 8);
    object.put('Filter', pdf.newName('DCTDecode'));
    if (grayscale) object.put('ColorSpace', pdf.newName('DeviceGray'));
    object.delete('DecodeParms');
    object.delete('Decode');
    object.writeRawStream(jpeg);
    if (use.softMask !== undefined && isSmaller) shrinkMask(pdf, use.softMask, width, height);
    if (use.isScan && isSmaller && step !== null) scanDpi = Math.min(step.dpi, scanDpi ?? Infinity);
  }
  onImage?.(uses.length, uses.length);
  return scanDpi;
}

/** A copy of the picture at the given size and in the given colours, scaled by the engine's filter. */
function drawn(source: mupdf.Pixmap, space: mupdf.ColorSpace, width: number, height: number) {
  const pixmap = new mupdf.Pixmap(space, [0, 0, width, height], false);
  // White, in the ink of each colour space.
  pixmap.clear(space.isSubtractive() ? 0 : 255);
  const image = new mupdf.Image(source);
  const device = new mupdf.DrawDevice(mupdf.Matrix.identity, pixmap);
  try {
    device.fillImage(image, [width, 0, 0, height, 0, 0], 1);
  } finally {
    device.close();
    // It holds the pixels it drew on, which would stay until the browser tidies up.
    device.destroy();
    image.destroy();
  }
  return pixmap;
}

/** A soft mask at the new size of its picture, compressed without loss when the file is saved. */
function shrinkMask(pdf: mupdf.PDFDocument, number: number, width: number, height: number) {
  const object = pdf.newIndirect(number);
  const image = ownImage(pdf, object);
  const source = image.toPixmap();
  image.destroy();
  const grey = drawn(source, mupdf.ColorSpace.DeviceGray, width, height);
  source.destroy();
  const [stride, pixels] = [grey.getStride(), grey.getPixels()];
  const samples = new Uint8Array(width * height);
  for (let y = 0; y < height; y++)
    samples.set(pixels.subarray(y * stride, y * stride + width), y * width);
  grey.destroy();
  object.put('Width', width);
  object.put('Height', height);
  object.put('BitsPerComponent', 8);
  object.put('ColorSpace', pdf.newName('DeviceGray'));
  object.delete('Filter');
  object.delete('DecodeParms');
  object.delete('Decode');
  object.writeStream(samples);
}
