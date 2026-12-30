import type * as mupdf from 'mupdf';
import type { Box, Picture } from '@pdf-tools/reading';

/** In pixels, the longer side. Word shows a page of pictures larger than this no better. */
const LARGEST = 2400;
/** Of a JPEG. */
const QUALITY = 92;
/** A picture with few colours is a drawing: as PNG it is smaller, and has no spots. */
const FEW_COLOURS = 256;
const LOOKED_AT = 20_000;

/** The pictures of a file as Word can take them. The same picture is kept once. */
export class PictureStore {
  readonly pictures = new Map<number, Picture>();
  readonly #known = new Map<string, number>();
  readonly #mu: typeof mupdf;

  readonly #putAside: ((picture: number, bytes: Uint8Array) => void) | undefined;
  readonly #keepsHoles: boolean;

  /**
   * With holes, a picture shows the page where its mask or its stencil has none of it. Without, as before the
   * layout, such a place is black: that is a fault, kept until the text alone may change too.
   */
  constructor(
    mu: typeof mupdf,
    putAside?: (picture: number, bytes: Uint8Array) => void,
    keepsHoles = false,
  ) {
    this.#mu = mu;
    this.#putAside = putAside;
    this.#keepsHoles = keepsHoles;
  }

  /** The part of a picture that is in the box, turned as it is on the page. Undefined if it cannot be drawn. */
  add(image: mupdf.Image, transform: mupdf.Matrix, box: Box): number | undefined {
    const picture = this.#draw(image, transform, box);
    if (picture === undefined) return undefined;
    const key = `${String(picture.width)} ${String(picture.height)} ${String(picture.bytes.length)} ${sumOf(picture.bytes)}`;
    const known = this.#known.get(key);
    if (known !== undefined) return known;
    const number = this.pictures.size;
    this.#known.set(key, number);
    this.#putAside?.(number, picture.bytes);
    this.pictures.set(
      number,
      this.#putAside === undefined ? picture : { ...picture, bytes: new Uint8Array() },
    );
    return number;
  }

  /** It is drawn by itself, so that its mask, its colours and the way it is turned are those of the page. */
  #draw(image: mupdf.Image, transform: mupdf.Matrix, box: Box): Picture | undefined {
    const mu = this.#mu;
    const [left, top, right, bottom] = box;
    const [across, down] = dotsPerPoint(image, transform);
    const most = Math.min(1, LARGEST / Math.max((right - left) * across, (bottom - top) * down));
    const width = Math.max(1, Math.round((right - left) * across * most));
    const height = Math.max(1, Math.round((bottom - top) * down * most));
    const mask = image.getMask();
    const isMask = image.getImageMask();
    const hasHoles = isMask || mask !== null;
    const pixmap = new mu.Pixmap(mu.ColorSpace.DeviceRGB, [0, 0, width, height], hasHoles);
    try {
      // With a value the engine makes the ground opaque, whatever the value is.
      if (hasHoles && this.#keepsHoles) pixmap.clear();
      else pixmap.clear(hasHoles ? 0 : 255);
      const toPixels = mu.Matrix.concat(transform, [
        width / (right - left),
        0,
        0,
        height / (bottom - top),
        (-left * width) / (right - left),
        (-top * height) / (bottom - top),
      ]);
      const device = new mu.DrawDevice(mu.Matrix.identity, pixmap);
      try {
        if (isMask) device.fillImageMask(image, toPixels, mu.ColorSpace.DeviceGray, [0], 1);
        else {
          // The engine leaves the mask of a picture to whoever draws it.
          const clip = this.#keepsHoles ? mask : null;
          if (clip !== null) device.clipImageMask(clip, toPixels);
          device.fillImage(image, toPixels, 1);
          if (clip !== null) device.popClip();
        }
        device.close();
      } finally {
        device.destroy();
      }
      if (hasHoles && isEmpty(pixmap, this.#keepsHoles)) return undefined;
      const isPng = hasHoles || hasFewColours(pixmap);
      const bytes = isPng ? pixmap.asPNG() : pixmap.asJPEG(QUALITY);
      return {
        type: isPng ? 'image/png' : 'image/jpeg',
        bytes: bytes.slice(),
        width,
        height,
      };
    } catch {
      // A picture that is broken in the file is broken on the page as well.
      return undefined;
    } finally {
      mask?.destroy();
      pixmap.destroy();
    }
  }
}

/**
 * How many dots a picture has for each point of the page, in both directions. Drawn with as many, an upright
 * picture keeps every dot as it is, also one that the page stretches.
 */
function dotsPerPoint(image: mupdf.Image, [a, b, c, d]: mupdf.Matrix): [number, number] {
  const [width, height] = [image.getWidth(), image.getHeight()];
  const isNone = (one: number, other: number) => Math.abs(one) < Math.abs(other) * 0.001;
  if (isNone(b, a) && isNone(c, d)) return [width / Math.abs(a), height / Math.abs(d)];
  if (isNone(a, b) && isNone(d, c)) return [height / Math.abs(c), width / Math.abs(b)];
  const both = Math.max(width / Math.hypot(a, b), height / Math.hypot(c, d));
  return [both, both];
}

function isEmpty(pixmap: mupdf.Pixmap, keepsHoles: boolean): boolean {
  // The components have the cover among them.
  const by = pixmap.getNumberOfComponents() + (keepsHoles ? 0 : pixmap.getAlpha());
  const pixels = pixmap.getPixels();
  for (let at = by - 1; at < pixels.length; at += by) if (pixels[at] !== 0) return false;
  return true;
}

function hasFewColours(pixmap: mupdf.Pixmap): boolean {
  const [pixels, by] = [pixmap.getPixels(), pixmap.getNumberOfComponents() + pixmap.getAlpha()];
  const step = Math.max(1, Math.floor(pixels.length / by / LOOKED_AT)) * by;
  const colours = new Set<number>();
  for (let at = 0; at + 2 < pixels.length; at += step) {
    colours.add(((pixels[at] ?? 0) << 16) | ((pixels[at + 1] ?? 0) << 8) | (pixels[at + 2] ?? 0));
    if (colours.size > FEW_COLOURS) return false;
  }
  return true;
}

/** Two sums of 32 bits, so that two pictures of one size are not taken for the same. */
function sumOf(bytes: Uint8Array): string {
  let [one, other] = [0x811c9dc5, 5381];
  for (const byte of bytes) {
    one = Math.imul(one ^ byte, 0x01000193);
    other = (Math.imul(other, 33) + byte) | 0;
  }
  return `${String(one)} ${String(other)}`;
}
