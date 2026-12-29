import {
  EngineError,
  type OnProgress,
  type PictureLayout,
  type RemoteEngine,
} from '@pdf-tools/pdf-core';
import type { PictureReport } from '@pdf-tools/ui';
import { checked } from '../checked.ts';
import { resultName } from '../names.ts';
import type { LocalOperation, NamedBlob, Operation } from '../workspace.ts';
import { blank, decode, draw, drawableShare, pixelsFor, release, small } from './decode.ts';
import { pictureKind } from './kind.ts';
import { saysNothing } from './notes.ts';
import { coloursFor } from './colours.ts';
import { blobOf } from './data-url.ts';
import { keepEncoder } from './connect.ts';
import { howWritten, settingsFor } from './jpeg/source.ts';
import { startJpeg } from './jpeg/write.ts';
import type { Space } from './profile.ts';
import { restful } from './rest.ts';
import { rowsOf } from './rows.ts';
import { fitToBytes, resizeOf, resizePlan } from './resize-plan.ts';

/** Making the document is followed by saving it, which cannot report how far it is. */
const SHARE_OF_MAKING = 0.9;

const oneOf = <Value extends string>(values: readonly [Value, ...Value[]], value: unknown) =>
  values.find((known) => known === value) ?? values[0];

/** One page for each picture, in the order of the list. */
export const imagesToPdf: Operation = (engine, { files, options }, onProgress) =>
  pdfOfPictures(
    engine,
    files,
    {
      page: oneOf(['image', 'a4', 'letter'], options['page']),
      orientation: oneOf(['auto', 'portrait', 'landscape'], options['orientation']),
      margin: oneOf(['none', 'small', 'large'], options['margin']),
    },
    onProgress,
  );

/** Each page has the size of its picture, unless told otherwise. */
export async function pdfOfPictures(
  engine: RemoteEngine,
  files: readonly File[],
  layout: PictureLayout = { page: 'image', orientation: 'auto', margin: 'none' },
  onProgress: OnProgress = () => undefined,
): Promise<NamedBlob> {
  const id = await engine.newDocument();
  try {
    for (const [index, file] of files.entries()) {
      await addPicture(engine, id, file, layout);
      onProgress(((index + 1) / files.length) * SHARE_OF_MAKING);
    }
    const [only] = files;
    const name =
      files.length === 1 && only !== undefined ? resultName(only.name, '.pdf') : 'images.pdf';
    const blob = await engine.save(id, { pack: true });
    await checked(engine, blob, { without: ['camera'] });
    return { name, blob };
  } finally {
    await engine.close(id);
  }
}

async function addPicture(engine: RemoteEngine, id: number, file: File, layout: PictureLayout) {
  // These go in as they are, without losing anything.
  const kind = pictureKind(new Uint8Array(await file.slice(0, 64).arrayBuffer()));
  if (kind === 'jpeg' || kind === 'png') {
    try {
      await engine.addPicture(id, file, layout);
      return;
    } catch (error) {
      if (!(error instanceof EngineError) || error.code !== 'engine-failure') throw error;
      // Of a rare kind that the engine does not know. The browser has shown it, so it can draw it.
    }
  }
  const picture = await decode(file);
  try {
    await engine.addPicture(id, pixelsFor(picture), layout);
  } finally {
    picture.close();
  }
}

/** Longest side of the pictures before and after, in pixels. */
const PREVIEW_SIZE = 240;
const JPEG = { type: 'image/jpeg', extension: 'jpg', background: 'white' } as const;
const PNG = { type: 'image/png', extension: 'png', background: undefined } as const;

const drawing = {
  context: (colorSpace: Space) => blank({ width: 8, height: 8 }, colorSpace)[1],
  open: async (file: Blob) => {
    const { element: image, close } = await decode(file);
    return { image, close };
  },
};

/** One picture in another size, drawn anew, so that nothing a camera wrote is left in it. */
export const resizeImage: LocalOperation = async ({ files: [file], options }, onProgress) => {
  if (file === undefined) throw new Error('Resizing needs one picture');
  const most = Number(options['kilobytes']);
  const target = most > 0 ? most * 1000 : undefined;
  const { type, extension, background } = options['format'] === 'png' ? PNG : JPEG;
  const picture = await decode(file);
  try {
    const plan = resizePlan(picture, resizeOf(options, picture));
    const share = drawableShare(plan.canvas);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const write = type === JPEG.type ? await startJpeg(await keepEncoder()) : undefined;
    const { space, profile } = await coloursFor(bytes, drawing, write);
    const full = draw(picture, share === 1 ? plan : scaled(plan, share), background, space);
    const source = howWritten(bytes);
    const rest = restful();
    const asJpeg = (canvas: HTMLCanvasElement, quality: number) => {
      const settings = settingsFor(source, quality);
      const context = canvas.getContext('2d');
      if (context === null) throw new EngineError('too-large');
      return write?.(rowsOf(context), canvas, { ...settings, ...(profile && { profile }) }, rest);
    };
    let tries = 0;
    const encode = async (scale: number, quality: number) => {
      const canvas = scale === 1 ? full : drawSmaller(full, scale, space);
      const blob = (await asJpeg(canvas, quality)) ?? (await encoded(canvas, type, quality));
      if (canvas !== full) release(canvas);
      // How many tries it takes is not known, so the bar slows down as it goes on.
      onProgress(1 - 0.9 ** ++tries);
      return blob;
    };
    const { blob, scale, reached } = await fitToBytes(encode, {
      target,
      takesQuality: type === JPEG.type,
    });
    release(full);
    if (!(await saysNothing(blob))) throw new EngineError('still-there');

    const result = await decode(blob);
    try {
      const report: PictureReport = {
        type: 'picture',
        before: {
          bytes: file.size,
          width: picture.width,
          height: picture.height,
          picture: small(picture, PREVIEW_SIZE),
        },
        after: {
          width: result.width,
          height: result.height,
          picture: small(result, PREVIEW_SIZE),
        },
        ...(target === undefined ? {} : { target, reached }),
        scaled: scale < 1,
        ...(share < 1
          ? { note: 'fewer-pixels' }
          : plan.to[2] > plan.from[2] + 1
            ? { note: 'enlarged' }
            : {}),
      };
      return { name: resultName(file.name, `-resized.${extension}`), blob, report };
    } finally {
      result.close();
    }
  } finally {
    picture.close();
  }
};

function scaled(plan: ReturnType<typeof resizePlan>, share: number): typeof plan {
  const [x, y, width, height] = plan.to;
  return {
    canvas: {
      width: Math.floor(plan.canvas.width * share),
      height: Math.floor(plan.canvas.height * share),
    },
    from: plan.from,
    to: [x * share, y * share, width * share, height * share],
  };
}

function drawSmaller(full: HTMLCanvasElement, scale: number, space: Space): HTMLCanvasElement {
  const width = Math.max(1, Math.round(full.width * scale));
  const height = Math.max(1, Math.round(full.height * scale));
  const plan = {
    canvas: { width, height },
    from: [0, 0, full.width, full.height],
    to: [0, 0, width, height],
  } as const;
  return draw(full, plan, undefined, space);
}

/** Encoding this many pixels at once blocks the page for about a quarter of a second. */
const MOST_PIXELS_AT_ONCE = 16_000_000;

/**
 * Encodes at once where it can. "toBlob" does its work when the browser is idle, and in Chromium
 * waits 1 to 7 seconds for that, each time. Fitting a size takes about ten tries.
 */
async function encoded(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  // Lets the page show how far it is, and answer to "Cancel".
  await new Promise((resolve) => setTimeout(resolve));
  const blob =
    canvas.width * canvas.height <= MOST_PIXELS_AT_ONCE
      ? blobOf(canvas.toDataURL(type, quality))
      : await new Promise<Blob | null>((resolve) => {
          canvas.toBlob(resolve, type, quality);
        });
  // Nothing comes when the canvas was too large for the device.
  if (blob?.type !== type) throw new EngineError('too-large');
  return blob;
}
