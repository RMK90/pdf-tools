import { EngineError, type EngineErrorCode } from '@pdf-tools/pdf-core';
import { zipFiles } from '@pdf-tools/pdf-core/archive';
import type { SheetLayout } from '@pdf-tools/ui/id-photo.tsx';
import { coloursFor } from './colours.ts';
import { withDensity } from './density.ts';
import { howWritten, settingsFor } from './jpeg/source.ts';
import { startJpeg, type Rows } from './jpeg/write.ts';
import { pictureKind } from './kind.ts';
import { saysNothing } from './notes.ts';
import { palettePng } from './palette-png.ts';
import type { Space } from './profile.ts';
import { fitBetween } from './resize-plan.ts';
import { rowsOf } from './rows.ts';
import { sheetPdf } from './sheet-pdf.ts';
import {
  mimeTypes,
  outputOf,
  type OutputFormat,
  type PictureCrop,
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
  /** Our own encoder for JPG. The browser's writes them without it. */
  readonly encoder?: ArrayBuffer;
}

/** Pixels of a JPG, which is drawn and written strip by strip. The format itself takes more. */
const MOST_IN_STRIPS = 100_000_000;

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

/** Worth a word: the same format already, no smaller version, fewer pixels, or made larger. */
export type PictureNote = 'same-format' | 'not-smaller' | 'fewer-pixels' | 'enlarged';

export interface MadePicture {
  readonly blob: Blob;
  readonly format: OutputFormat;
  readonly before: Facts;
  readonly after: Facts;
  readonly note?: PictureNote;
}

/** What a page and a worker each do in their own way. */
export interface Surface<Canvas extends PixelSize & CanvasImageSource> {
  readonly open: (file: Blob) => Promise<OpenPicture>;
  readonly canvas: (width: number, height: number) => Canvas;
  /** Kept in ordinary memory: every canvas here is read back. */
  readonly context: (canvas: Canvas, space?: Space) => Context | null;
  readonly encode: (canvas: Canvas, type: string, quality?: number) => Promise<Blob | null>;
  /** Waited for between the strips of a JPG, where a page has to stay awake. */
  readonly rest?: () => Promise<void> | undefined;
}

export interface OpenPicture {
  readonly image: CanvasImageSource;
  readonly width: number;
  readonly height: number;
  readonly close: () => void;
}

export async function makePicture<Canvas extends PixelSize & CanvasImageSource>(
  surface: Surface<Canvas>,
  { file, work, maxPixels, preview, encoder }: PictureJob,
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

    const crop = work.type === 'crop' ? work : undefined;
    const part = crop?.box ?? { x: 0, y: 0, ...sizeOf(picture) };
    const wanted = crop?.size ?? part;
    // Compressing keeps the browser's encoder and its qualities (docs/tools/images.md).
    const isOwn = encoder !== undefined && output.format === 'jpg' && work.type !== 'compress';
    const pixels = wanted.width * wanted.height;
    const most = isOwn ? Math.max(maxPixels, MOST_IN_STRIPS) : maxPixels;
    const share = Math.min(1, Math.sqrt(most / pixels));
    const size = scaled(wanted, share);
    const write = isOwn ? await startJpeg(encoder) : undefined;
    const drawing = {
      context: (space: Space) => surface.context(surface.canvas(8, 8), space),
      open: surface.open,
    };
    const { space, profile } =
      work.type === 'compress'
        ? ({ space: 'srgb' } as const)
        : await coloursFor(bytes, drawing, write);
    // Too large for a canvas of this device, so it is drawn in strips.
    const canvas =
      size.width * size.height > maxPixels
        ? undefined
        : drawn(surface, picture, part, size, output.format === 'jpg', space);
    if (crop?.isRound === true && canvas !== undefined)
      cutRound(contextOf(surface, canvas), canvas);
    let blob: Blob;
    try {
      const source = howWritten(bytes);
      const rows =
        canvas === undefined
          ? strips(surface, picture, part, size, space)
          : rowsOf(contextOf(surface, canvas, space));
      const written = (quality?: number) =>
        write === undefined
          ? encodedOn(canvas, quality)
          : write(
              rows,
              size,
              {
                ...settingsFor(source, quality),
                ...(crop?.dpi === undefined ? {} : { dpi: crop.dpi }),
                ...(profile === undefined ? {} : { profile }),
              },
              surface.rest,
            );
      const encodedOn = (on: Canvas | undefined, quality = output.quality) => {
        if (on === undefined) throw new EngineError('too-large');
        return encoded(surface, on, { ...output, ...(quality === undefined ? {} : { quality }) });
      };
      const dense = async (made: Blob) => {
        if (crop?.dpi === undefined || isOwn) return made;
        const bytes = withDensity(new Uint8Array(await made.arrayBuffer()), crop.dpi);
        return new Blob([bytes], { type: made.type });
      };
      blob =
        crop?.fits === undefined || output.format !== 'jpg'
          ? await dense(await written())
          : await fitBetween(async (quality) => dense(await written(quality)), crop.fits);
    } finally {
      if (canvas !== undefined) release(canvas);
    }
    if (work.type === 'compress' && blob.size >= file.size) {
      // Another format would not be the same file, so then the new one is handed over all the same.
      if (kind === 'jpeg' || kind === 'png' || kind === 'webp-photo' || kind === 'webp-exact')
        return asItWas(output.format, 'not-smaller');
    }
    if (!(await saysNothing(blob))) throw new EngineError('still-there');
    // Read back: what the browser wrote is a picture, and this is how it looks.
    const result = await open(surface, blob, false);
    try {
      const after = factsOf(surface, result, preview);
      return {
        blob,
        format: output.format,
        before,
        after,
        ...(share < 1
          ? { note: 'fewer-pixels' }
          : part.width < wanted.width - 1
            ? { note: 'enlarged' }
            : {}),
      };
    } finally {
      result.close();
    }
  } finally {
    picture.close();
  }
}

/** The size of a picture and a small version of it. */
async function seen<Canvas extends PixelSize & CanvasImageSource>(
  surface: Surface<Canvas>,
  file: Blob,
  preview: number,
): Promise<Facts> {
  if (pictureKind(new Uint8Array(await file.arrayBuffer())) === undefined)
    throw new EngineError('unsupported-file');
  const picture = await open(surface, file, false);
  try {
    return factsOf(surface, picture, preview);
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

function contextOf<Canvas extends PixelSize & CanvasImageSource>(
  surface: Pick<Surface<Canvas>, 'context'>,
  canvas: Canvas,
  space?: Space,
): Context {
  const context = surface.context(canvas, space);
  if (context === null) throw new EngineError('too-large');
  context.imageSmoothingQuality = 'high';
  return context;
}

const sizeOf = ({ width, height }: PixelSize): PixelSize => ({ width, height });
const scaled = ({ width, height }: PixelSize, share: number): PixelSize => ({
  width: Math.max(1, Math.floor(width * share)),
  height: Math.max(1, Math.floor(height * share)),
});

/** A part of a picture on a new canvas, in the size asked for. */
function drawn<Canvas extends PixelSize & CanvasImageSource>(
  surface: Surface<Canvas>,
  { image, width, height }: OpenPicture,
  part: PictureCrop['box'],
  size: PixelSize,
  isOnWhite: boolean,
  space: Space = 'srgb',
): Canvas {
  let last: Canvas | undefined;
  const draw = (to: PixelSize): Canvas => {
    const canvas = surface.canvas(to.width, to.height);
    const context = contextOf(surface, canvas, space);
    if (isOnWhite) {
      context.fillStyle = 'white';
      context.fillRect(0, 0, to.width, to.height);
    }
    if (last !== undefined) {
      context.drawImage(last, 0, 0, to.width, to.height);
      release(last);
    } else {
      // All of the picture, so that only the part falls on the canvas. Asked for a part, WebKit takes
      // it from the photograph as it lay in the camera, not as it is seen.
      const [wide, high] = [to.width / part.width, to.height / part.height];
      context.drawImage(image, -part.x * wide, -part.y * high, width * wide, height * high);
    }
    return canvas;
  };
  // Far smaller in one step would skip pixels and leave jagged edges. Halves do not.
  let now = sizeOf(part);
  while (now.width > size.width * 2 && now.height > size.height * 2) {
    now = { width: Math.ceil(now.width / 2), height: Math.ceil(now.height / 2) };
    last = draw(now);
  }
  return draw(size);
}

/** A part of a picture that is too large for one canvas. Each strip is drawn when it is asked for. */
function strips<Canvas extends PixelSize & CanvasImageSource>(
  surface: Surface<Canvas>,
  { image, width, height }: OpenPicture,
  part: PictureCrop['box'],
  size: PixelSize,
  space: Space,
): Rows {
  const [wide, high] = [size.width / part.width, size.height / part.height];
  return (from, count) => {
    const canvas = surface.canvas(size.width, count);
    try {
      const context = contextOf(surface, canvas, space);
      context.fillStyle = 'white';
      context.fillRect(0, 0, size.width, count);
      context.drawImage(image, -part.x * wide, -part.y * high - from, width * wide, height * high);
      return rowsOf(context)(0, count);
    } finally {
      release(canvas);
    }
  };
}

/** Leaves only what is inside the largest circle, with a soft edge. */
function cutRound(context: Context, { width, height }: PixelSize): void {
  context.globalCompositeOperation = 'destination-in';
  context.beginPath();
  context.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, 2 * Math.PI);
  context.fill();
}

async function encoded<Canvas extends PixelSize & CanvasImageSource>(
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

function factsOf<Canvas extends PixelSize & CanvasImageSource>(
  surface: Surface<Canvas>,
  picture: OpenPicture,
  preview: number | undefined,
): Facts {
  const { width, height } = picture;
  if (preview === undefined) return { width, height, picture: undefined };
  const size = scaled(picture, Math.min(1, preview / Math.max(width, height)));
  const canvas = drawn(surface, picture, { x: 0, y: 0, width, height }, size, true);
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

/** A photo as many times as a sheet of paper holds (docs/tools/id-photos.md). */
export interface SheetJob {
  readonly photo: Blob;
  /** Of one photo, in millimetres. */
  readonly size: { readonly width: number; readonly height: number };
  readonly layout: SheetLayout;
  readonly type: 'jpg' | 'pdf';
  readonly encoder?: ArrayBuffer;
}

const SHEET_DPI = 300;
const SHEET_QUALITY = 0.95;

async function makeSheet<Canvas extends PixelSize & CanvasImageSource>(
  surface: Surface<Canvas>,
  { photo, size, layout, type, encoder }: SheetJob,
): Promise<Blob> {
  const picture = await open(surface, photo, false);
  try {
    if (type === 'pdf') {
      const { width, height } = picture;
      const bytes = new Uint8Array(await photo.arrayBuffer());
      const file = sheetPdf({ bytes, width, height }, size, layout);
      return new Blob([file], { type: 'application/pdf' });
    }
    const pixels = (millimetres: number) => Math.round((millimetres / 25.4) * SHEET_DPI);
    const canvas = surface.canvas(pixels(layout.page.width), pixels(layout.page.height));
    try {
      const context = contextOf(surface, canvas);
      context.fillStyle = 'white';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.strokeStyle = 'rgb(153 153 153)';
      context.lineWidth = 1;
      const [width, height] = [pixels(size.width), pixels(size.height)];
      for (const { x, y } of layout.places) {
        const [left, top] = [pixels(x), pixels(y)];
        context.drawImage(picture.image, left, top, width, height);
        // Around the photo and not on it, which keeps its size. Between photos that touch, one line.
        context.strokeRect(left - 0.5, top - 0.5, width + 1, height + 1);
      }
      if (encoder !== undefined) {
        const write = await startJpeg(encoder);
        const source = howWritten(new Uint8Array(await photo.arrayBuffer()));
        const settings = settingsFor(source, SHEET_QUALITY);
        const rows = rowsOf(context);
        return await write(rows, sizeOf(canvas), { ...settings, dpi: SHEET_DPI }, surface.rest);
      }
      const blob = await encoded(surface, canvas, { format: 'jpg', quality: SHEET_QUALITY });
      const dense = withDensity(new Uint8Array(await blob.arrayBuffer()), SHEET_DPI);
      return new Blob([dense], { type: blob.type });
    } finally {
      release(canvas);
    }
  } finally {
    picture.close();
  }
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
  | { readonly look: Blob; readonly preview: number }
  | { readonly sheet: SheetJob }
  | { readonly zip: readonly { readonly name: string; readonly blob: Blob }[] };
/** Name of a worker that lets the page decode pictures. */
export const PAGE_DECODES = 'page-decodes';
export interface DecodeRequest {
  readonly decode: Blob;
  /** Takes the picture, or nothing if the page cannot read it. */
  readonly port: MessagePort;
}
export type PictureAnswer =
  | { readonly made: MadePicture }
  | { readonly seen: Facts }
  | { readonly zipped: Blob }
  | { readonly sheet: Blob }
  | { readonly error: EngineErrorCode };

export async function answer<Canvas extends PixelSize & CanvasImageSource>(
  surface: Surface<Canvas>,
  request: PictureRequest,
): Promise<PictureAnswer> {
  try {
    if ('look' in request) return { seen: await seen(surface, request.look, request.preview) };
    if ('sheet' in request) return { sheet: await makeSheet(surface, request.sheet) };
    return 'zip' in request
      ? { zipped: await zip(request.zip) }
      : { made: await makePicture(surface, request.picture) };
  } catch (error) {
    return { error: error instanceof EngineError ? error.code : 'engine-failure' };
  }
}
