import type * as mupdf from 'mupdf';
import type { Box, Picture } from '@pdf-tools/reading';

/** In pixels, the longer side. Word shows a page of pictures larger than this no better. */
const LARGEST = 2400;
/** Of a JPEG. */
const QUALITY = 92;
/** A picture with few colours is a drawing: as PNG it is smaller, and has no spots. */
const FEW_COLOURS = 256;
const LOOKED_AT = 20_000;
/** In dots: a photo of this size is small enough in any format. */
const SMALL = 250_000;
/** The cover of a dot that is drawn whole. Through a stencil the engine gives 254 of 255. */
const FULL = 250;

/** The pictures of a file as Word can take them. The same picture is kept once. */
export class PictureStore {
  readonly pictures = new Map<number, Picture>();
  readonly #known = new Map<string, number>();
  readonly #mu: typeof mupdf;

  readonly #putAside: ((picture: number, bytes: Uint8Array) => void) | undefined;

  constructor(mu: typeof mupdf, putAside?: (picture: number, bytes: Uint8Array) => void) {
    this.#mu = mu;
    this.#putAside = putAside;
  }

  /** The part of a picture that is in the box, turned as it is on the page. Undefined if it cannot be drawn. */
  add(image: mupdf.Image, transform: mupdf.Matrix, box: Box): number | undefined {
    const picture = this.#draw(image, transform, box);
    return picture === undefined ? undefined : this.#numberOf(picture);
  }

  /** What was drawn by somebody else, unless nothing is on it. */
  keep(pixmap: mupdf.Pixmap): number | undefined {
    if (isEmpty(pixmap)) return undefined;
    const [width, height] = [pixmap.getWidth(), pixmap.getHeight()];
    return this.#numberOf({ type: 'image/png', bytes: pixmap.asPNG().slice(), width, height });
  }

  /**
   * A picture with holes. A photo is many times as large as one, so a large one gets the white of the page
   * instead of them, unless there is another picture under it.
   */
  keepPhoto(draw: (hasHoles: boolean) => mupdf.Pixmap, isOver: boolean): number | undefined {
    const pixmap = draw(true);
    const [width, height] = [pixmap.getWidth(), pixmap.getHeight()];
    try {
      if (isEmpty(pixmap)) return undefined;
      if (isOver || width * height <= SMALL || hasFewColours(pixmap)) return this.keep(pixmap);
    } finally {
      pixmap.destroy();
    }
    const whole = draw(false);
    try {
      const bytes = whole.asJPEG(QUALITY).slice();
      return this.#numberOf({ type: 'image/jpeg', bytes, width, height });
    } finally {
      whole.destroy();
    }
  }

  #numberOf(picture: Picture): number {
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
      // With a value, also with 0, the engine makes the ground opaque.
      if (hasHoles) pixmap.clear();
      else pixmap.clear(255);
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
          if (mask !== null) device.clipImageMask(mask, toPixels);
          device.fillImage(image, toPixels, 1);
          if (mask !== null) device.popClip();
        }
        device.close();
      } finally {
        device.destroy();
      }
      if (hasHoles && isEmpty(pixmap)) return undefined;
      // A stencil without a hole is an area of one colour, which the engine does not name here.
      if (isMask && isEach(pixmap, (cover) => cover >= FULL)) return undefined;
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

const isEmpty = (pixmap: mupdf.Pixmap) => isEach(pixmap, (cover) => cover === 0);

/** Whether the cover of every dot is so. The components have the cover among them. */
function isEach(pixmap: mupdf.Pixmap, isSo: (cover: number) => boolean): boolean {
  const by = pixmap.getNumberOfComponents();
  const pixels = pixmap.getPixels();
  for (let at = by - 1; at < pixels.length; at += by) if (!isSo(pixels[at] ?? 0)) return false;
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
