import { EngineError, type PicturePixels } from '@pdf-tools/pdf-core';
import type { PixelSize, Thumbnail } from '@pdf-tools/ui';
import { withoutWhite } from './background.ts';
import { pictureKind, type PictureKind } from './kind.ts';
import type { Space } from './profile.ts';
import type { ResizePlan } from './resize-plan.ts';

/** Longest side of the picture in the list of files, in pixels. */
export const THUMBNAIL_SIZE = 160;
/**
 * The most pixels drawn at once. Phones refuse larger canvases without saying so, and show
 * nothing. Computers have more room.
 */
export const maxPixels = () =>
  matchMedia('(hover: none) and (pointer: coarse)').matches ? 16_000_000 : 100_000_000;

/** A decoded picture. The browser shows it upright, as its camera was held. */
export interface Decoded extends PixelSize {
  readonly kind: PictureKind;
  readonly element: HTMLImageElement;
  /** Lets go of the file. */
  readonly close: () => void;
}

/** Decodes a file with the browser's own decoders, whatever its name says. */
export async function decode(file: Blob): Promise<Decoded> {
  const kind = pictureKind(new Uint8Array(await file.arrayBuffer()));
  if (kind === undefined) throw new EngineError('unsupported-file');
  // Without a type, so that the browser goes by the content as well.
  const url = URL.createObjectURL(file.slice());
  const element = new Image();
  const close = () => {
    URL.revokeObjectURL(url);
    element.removeAttribute('src');
  };
  element.src = url;
  try {
    await element.decode();
  } catch {
    close();
    // Only some browsers can read photographs of recent phones.
    throw new EngineError(kind === 'heic' || kind === 'avif' ? 'unsupported-file' : 'corrupt');
  }
  return { kind, element, width: element.naturalWidth, height: element.naturalHeight, close };
}

/** What the list of files shows about a picture. */
export async function readPicture(
  file: File,
): Promise<PixelSize & { readonly thumbnail: Thumbnail }> {
  const picture = await decode(file);
  try {
    const { width, height } = picture;
    return { width, height, thumbnail: small(picture, THUMBNAIL_SIZE) };
  } finally {
    picture.close();
  }
}

/** The most pixels of a picture put on a page. More is not seen at the size of a signature. */
const STAMP_PIXELS = 4_000_000;

/** A picture to put on pages, without its paper if asked. */
export async function readStampPicture(file: File, cutsPaper: boolean): Promise<PicturePixels> {
  const picture = await decode(file);
  try {
    const scale = Math.min(1, Math.sqrt(STAMP_PIXELS / (picture.width * picture.height)));
    const drawn = pixelsOf(draw(picture, whole(picture, scale)));
    const isPhoto = !cutsPaper && ['jpeg', 'webp-photo', 'heic', 'avif'].includes(picture.kind);
    return { ...(cutsPaper ? withoutWhite(drawn) : drawn), isPhoto };
  } finally {
    picture.close();
  }
}

/** A small version, "fit" pixels on its longest side. */
export function small(picture: Decoded, fit: number): Thumbnail {
  const scale = Math.min(1, fit / Math.max(picture.width, picture.height));
  const canvas = draw(picture, whole(picture, scale), 'white');
  return pixelsOf(canvas);
}

/** The pixels of a picture that a PDF cannot hold as it is. */
export function pixelsFor(picture: Decoded): PicturePixels {
  const scale = Math.min(1, Math.sqrt(maxPixels() / (picture.width * picture.height)));
  const isPhoto = ['webp-photo', 'heic', 'avif'].includes(picture.kind);
  return { ...pixelsOf(draw(picture, whole(picture, scale))), isPhoto };
}

/** Share of the width and height that a canvas of this size can have on this device. */
export const drawableShare = ({ width, height }: PixelSize): number =>
  Math.min(1, Math.sqrt(maxPixels() / (width * height)));

/** Everything of a picture, scaled. */
const whole = ({ width, height }: PixelSize, scale: number): ResizePlan => {
  const size = {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
  return { canvas: size, from: [0, 0, width, height], to: [0, 0, size.width, size.height] };
};

export type Drawable = HTMLCanvasElement | Decoded;

/** Draws a part of a picture on a new canvas, over a background if one is given. */
export function draw(
  source: Drawable,
  plan: ResizePlan,
  background?: string,
  space?: Space,
): HTMLCanvasElement {
  const [canvas, context] = blank(plan.canvas, space);
  if (background !== undefined) {
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  let from = plan.from;
  let image: CanvasImageSource = source instanceof HTMLCanvasElement ? source : source.element;
  const [x, y, width, height] = plan.to;
  // Far smaller in one step would skip pixels and leave jagged edges. Halves do not.
  while (from[2] > width * 2 && from[3] > height * 2) {
    const half = { width: Math.ceil(from[2] / 2), height: Math.ceil(from[3] / 2) };
    const [step, stepContext] = blank(half, space);
    stepContext.drawImage(image, ...from, 0, 0, half.width, half.height);
    if (image instanceof HTMLCanvasElement && image !== source) release(image);
    image = step;
    from = [0, 0, half.width, half.height];
  }
  context.drawImage(image, ...from, x, y, width, height);
  if (image instanceof HTMLCanvasElement && image !== source) release(image);
  return canvas;
}

export function blank(
  { width, height }: PixelSize,
  colorSpace: Space = 'srgb',
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  // Kept in ordinary memory: every canvas here is read back, some many times.
  const context = canvas.getContext('2d', { willReadFrequently: true, colorSpace });
  if (context === null) throw new EngineError('too-large');
  context.imageSmoothingQuality = 'high';
  return [canvas, context];
}

/** Phones keep the memory of a canvas for a while unless it is made small. */
export function release(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

function pixelsOf(canvas: HTMLCanvasElement): Thumbnail {
  const { width, height } = canvas;
  try {
    const data = canvas.getContext('2d')?.getImageData(0, 0, width, height).data;
    if (data === undefined) throw new EngineError('too-large');
    return { width, height, pixels: data };
  } catch {
    throw new EngineError('too-large');
  } finally {
    release(canvas);
  }
}
