import * as mupdf from 'mupdf';
import type { ByteSource } from '../engine.ts';
import { cleanJpeg, type Orientation } from './jpeg.ts';
import { placePicture, type PictureLayout } from './layout.ts';

export type { PictureLayout } from './layout.ts';

/** Pixels as a browser decoded them, for formats that a PDF cannot hold. */
export interface PicturePixels {
  readonly width: number;
  readonly height: number;
  /** RGBA. */
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
  /** A photograph is stored as JPEG, unless it has see-through parts. The rest keeps every pixel. */
  readonly isPhoto: boolean;
}

/** Quality of photographs that have to be stored anew. Differences cannot be seen. */
const PHOTO_QUALITY = 92;

/** Adds a page with one picture at the end of a document (docs/tools/images.md). */
export function addPicture(
  document: mupdf.PDFDocument,
  picture: ByteSource | PicturePixels,
  layout: PictureLayout,
): void {
  const { image, size, matrixFor } = loadPicture(picture);
  try {
    const { page, box } = placePicture(size, layout);
    const resources = document.newDictionary();
    const pictures = document.newDictionary();
    pictures.put('Picture', document.addImage(image));
    resources.put('XObject', pictures);
    const matrix = matrixFor(box).map((value) => String(Number(value.toFixed(4))));
    document.insertPage(
      -1,
      document.addPage([0, 0, ...page], 0, resources, `q ${matrix.join(' ')} cm /Picture Do Q`),
    );
  } finally {
    image.destroy();
  }
}

export interface LoadedPicture {
  readonly image: mupdf.Image;
  /** In pixels, held upright. */
  readonly size: readonly [width: number, height: number];
  /** Draws it upright in a box. Maps a square of side 1. */
  readonly matrixFor: (
    box: readonly [x: number, y: number, width: number, height: number],
  ) => readonly number[];
}

/** A picture ready to go into a document. Destroy its image after use. */
export function loadPicture(picture: ByteSource | PicturePixels): LoadedPicture {
  const { image, orientation } =
    'pixels' in picture
      ? { image: fromPixels(picture), orientation: 1 as const }
      : fromFile(picture);
  const [width, height] = [image.getWidth(), image.getHeight()];
  return {
    image,
    size: orientation > 4 ? [height, width] : [width, height],
    matrixFor: (box) => placed(orientation, box),
  };
}

function fromFile(source: ByteSource): { image: mupdf.Image; orientation: Orientation } {
  const bytes = source.read(0, source.size);
  // Any other format the engine reads, such as PNG: only its pixels go into the document.
  const { bytes: picture, orientation } = cleanJpeg(bytes) ?? { bytes, orientation: 1 as const };
  return { image: new mupdf.Image(picture), orientation };
}

function fromPixels({ width, height, pixels, isPhoto }: PicturePixels): mupdf.Image {
  const colours = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, width, height], false);
  try {
    const rgb = colours.getPixels();
    let isOpaque = true;
    for (let from = 0, to = 0; from < pixels.length; from += 4, to += 3) {
      rgb[to] = pixels[from] ?? 0;
      rgb[to + 1] = pixels[from + 1] ?? 0;
      rgb[to + 2] = pixels[from + 2] ?? 0;
      isOpaque &&= pixels[from + 3] === 255;
    }
    if (!isOpaque) {
      const mask = opacityOf({ width, height, pixels });
      try {
        return new mupdf.Image(colours, mask);
      } finally {
        mask.destroy();
      }
    }
    return isPhoto
      ? new mupdf.Image(colours.asJPEG(PHOTO_QUALITY).slice())
      : new mupdf.Image(colours);
  } finally {
    colours.destroy();
  }
}

function opacityOf({ width, height, pixels }: Omit<PicturePixels, 'isPhoto'>): mupdf.Image {
  const grey = new mupdf.Pixmap(mupdf.ColorSpace.DeviceGray, [0, 0, width, height], false);
  try {
    const values = grey.getPixels();
    for (let at = 0; at < width * height; at++) values[at] = pixels[at * 4 + 3] ?? 255;
    return new mupdf.Image(grey);
  } finally {
    grey.destroy();
  }
}

/** The matrix that draws a stored picture upright in a box. It maps a square of side 1. */
function placed(
  orientation: Orientation,
  [x, y, w, h]: readonly [number, number, number, number],
): readonly number[] {
  switch (orientation) {
    case 1:
      return [w, 0, 0, h, x, y];
    case 2:
      return [-w, 0, 0, h, x + w, y];
    case 3:
      return [-w, 0, 0, -h, x + w, y + h];
    case 4:
      return [w, 0, 0, -h, x, y + h];
    case 5:
      return [0, -h, -w, 0, x + w, y + h];
    case 6:
      return [0, -h, w, 0, x, y + h];
    case 7:
      return [0, h, w, 0, x, y];
    case 8:
      return [0, h, -w, 0, x + w, y];
  }
}
