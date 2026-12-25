import { EngineError, type EngineErrorCode } from '@pdf-tools/pdf-core';
import { zipFiles } from '@pdf-tools/pdf-core/archive';
import { pictureKind } from './kind.ts';
import { palettePng } from './palette-png.ts';
import {
  mimeTypes,
  outputOf,
  type OutputFormat,
  type PictureOutput,
  type PictureWork,
} from './picture-plan.ts';

/**
 * Makes one picture from another. Runs in a worker, or on the page in a browser that has no canvas
 * for workers. Loaded only by the tools that need it.
 */
export interface PictureJob {
  readonly file: Blob;
  readonly work: PictureWork;
  /** The most pixels that this device can draw at once. */
  readonly maxPixels: number;
  /** Longest side of small pictures before and after. None without it. */
  readonly preview?: number;
}

interface PixelSize {
  width: number;
  height: number;
}

interface Small {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

interface Facts {
  readonly width: number;
  readonly height: number;
  readonly picture: Small | undefined;
}

/** Worth a word: the same format already, no smaller version, or fewer pixels than before. */
export type PictureNote = 'same-format' | 'not-smaller' | 'fewer-pixels';

export interface MadePicture {
  readonly blob: Blob;
  readonly format: OutputFormat;
  readonly before: Facts;
  readonly after: Facts;
  readonly note?: PictureNote;
}

/** What a page and a worker each do in their own way. */
export interface Surface<Canvas extends PixelSize> {
  readonly open: (file: Blob) => Promise<OpenPicture>;
  readonly canvas: (width: number, height: number) => Canvas;
  /** Kept in ordinary memory: every canvas here is read back. */
  readonly context: (canvas: Canvas) => Context | null;
  readonly encode: (canvas: Canvas, type: string, quality?: number) => Promise<Blob | null>;
}

export interface OpenPicture {
  readonly image: CanvasImageSource;
  readonly width: number;
  readonly height: number;
  readonly close: () => void;
}

export async function makePicture<Canvas extends PixelSize>(
  surface: Surface<Canvas>,
  { file, work, maxPixels, preview }: PictureJob,
): Promise<MadePicture> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = pictureKind(bytes);
  if (kind === undefined) throw new EngineError('unsupported-file');
  const output = outputOf(kind, work);
  const picture = await open(surface, file, kind === 'heic' || kind === 'avif');
  try {
    const before = factsOf(surface, picture, preview);
    const asItWas = (format: OutputFormat, note: PictureNote): MadePicture => ({
      blob: new Blob([bytes], { type: mimeTypes[format] }),
      format,
      before,
      after: before,
      note,
    });
    if ('keeps' in output) return asItWas(output.keeps, 'same-format');

    const share = Math.min(1, Math.sqrt(maxPixels / (picture.width * picture.height)));
    const canvas = drawn(surface, picture, share, output.format === 'jpg');
    let blob: Blob;
    try {
      blob = await encoded(surface, canvas, output);
    } finally {
      release(canvas);
    }
    if (work.type === 'compress' && blob.size >= file.size) {
      // Another format would not be the same file, so then the new one is handed over all the same.
      if (kind === 'jpeg' || kind === 'png' || kind === 'webp-photo' || kind === 'webp-exact')
        return asItWas(output.format, 'not-smaller');
    }
    // Read back: what the browser wrote is a picture, and this is how it looks.
    const result = await open(surface, blob, false);
    try {
      const after = factsOf(surface, result, preview);
      return {
        blob,
        format: output.format,
        before,
        after,
        ...(share < 1 ? { note: 'fewer-pixels' } : {}),
      };
    } finally {
      result.close();
    }
  } finally {
    picture.close();
  }
}

async function open(
  surface: Pick<Surface<never>, 'open'>,
  file: Blob,
  isRare: boolean,
): Promise<OpenPicture> {
  try {
    return await surface.open(file);
  } catch {
    // Only some browsers can read photographs of recent phones.
    throw new EngineError(isRare ? 'unsupported-file' : 'corrupt');
  }
}

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function contextOf<Canvas extends PixelSize>(
  surface: Pick<Surface<Canvas>, 'context'>,
  canvas: Canvas,
): Context {
  const context = surface.context(canvas);
  if (context === null) throw new EngineError('too-large');
  context.imageSmoothingQuality = 'high';
  return context;
}

function drawn<Canvas extends PixelSize>(
  surface: Surface<Canvas>,
  { image, width, height }: OpenPicture,
  share: number,
  isOnWhite: boolean,
): Canvas {
  const canvas = surface.canvas(
    Math.max(1, Math.floor(width * share)),
    Math.max(1, Math.floor(height * share)),
  );
  const context = contextOf(surface, canvas);
  if (isOnWhite) {
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function encoded<Canvas extends PixelSize>(
  surface: Surface<Canvas>,
  canvas: Canvas,
  { format, quality, colours }: Exclude<PictureOutput, { keeps: OutputFormat }>,
): Promise<Blob> {
  if (colours !== undefined) {
    const { width, height } = canvas;
    const pixels = contextOf(surface, canvas).getImageData(0, 0, width, height).data;
    return palettePng({ width, height, pixels }, colours);
  }
  const blob = await surface.encode(canvas, mimeTypes[format], quality).catch(() => null);
  // Nothing comes when the canvas was too large for the device.
  if (blob === null || blob.size === 0) throw new EngineError('too-large');
  // A browser that cannot write a format gives a PNG instead, without a word.
  const made = pictureKind(new Uint8Array(await blob.slice(0, 64).arrayBuffer()));
  const isRight = { jpg: made === 'jpeg', png: made === 'png', webp: made?.startsWith('webp') }[
    format
  ];
  if (isRight !== true) throw new EngineError('unwritable-format');
  return blob;
}

function factsOf<Canvas extends PixelSize>(
  surface: Surface<Canvas>,
  picture: OpenPicture,
  preview: number | undefined,
): Facts {
  const { width, height } = picture;
  if (preview === undefined) return { width, height, picture: undefined };
  const canvas = drawn(surface, picture, Math.min(1, preview / Math.max(width, height)), true);
  try {
    const { data } = contextOf(surface, canvas).getImageData(0, 0, canvas.width, canvas.height);
    return { width, height, picture: { width: canvas.width, height: canvas.height, pixels: data } };
  } finally {
    release(canvas);
  }
}

/** Phones keep the memory of a canvas for a while unless it is made small. */
function release(canvas: PixelSize): void {
  canvas.width = 0;
  canvas.height = 0;
}

export async function zip(files: readonly { name: string; blob: Blob }[]): Promise<Blob> {
  const read = [];
  for (const { name, blob } of files)
    read.push({ name, bytes: new Uint8Array(await blob.arrayBuffer()) });
  return zipFiles(read);
}

/** What goes to the worker and what comes back. Only codes of errors, never their text. */
export type PictureRequest =
  | { readonly picture: PictureJob }
  | { readonly zip: readonly { readonly name: string; readonly blob: Blob }[] };
export type PictureAnswer =
  { readonly made: MadePicture } | { readonly zipped: Blob } | { readonly error: EngineErrorCode };

export async function answer<Canvas extends PixelSize>(
  surface: Surface<Canvas>,
  request: PictureRequest,
): Promise<PictureAnswer> {
  try {
    return 'zip' in request
      ? { zipped: await zip(request.zip) }
      : { made: await makePicture(surface, request.picture) };
  } catch (error) {
    return { error: error instanceof EngineError ? error.code : 'engine-failure' };
  }
}
