import { EngineError, type PictureLayout, type RemoteEngine } from '@pdf-tools/pdf-core';
import type { OptionValues, PictureReport } from '@pdf-tools/ui';
import { resultName } from '../names.ts';
import type { LocalOperation, Operation } from '../workspace.ts';
import { decode, draw, drawableShare, pixelsFor, release, small } from './decode.ts';
import { pictureKind } from './kind.ts';
import { fitToBytes, resizePlan, type Resize } from './resize-plan.ts';

/** Making the document is followed by saving it, which cannot report how far it is. */
const SHARE_OF_MAKING = 0.9;

const oneOf = <Value extends string>(values: readonly [Value, ...Value[]], value: unknown) =>
  values.find((known) => known === value) ?? values[0];

/** One page for each picture, in the order of the list. */
export const imagesToPdf: Operation = async (engine, { files, options }, onProgress) => {
  const layout: PictureLayout = {
    page: oneOf(['image', 'a4', 'letter'], options['page']),
    orientation: oneOf(['auto', 'portrait', 'landscape'], options['orientation']),
    margin: oneOf(['none', 'small', 'large'], options['margin']),
  };
  const id = await engine.newDocument();
  try {
    for (const [index, file] of files.entries()) {
      await addPicture(engine, id, file, layout);
      onProgress(((index + 1) / files.length) * SHARE_OF_MAKING);
    }
    const [only] = files;
    const name =
      files.length === 1 && only !== undefined ? resultName(only.name, '.pdf') : 'images.pdf';
    return { name, blob: await engine.save(id, { pack: true }) };
  } finally {
    await engine.close(id);
  }
};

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

/** One picture in another size, drawn anew, so that nothing a camera wrote is left in it. */
export const resizeImage: LocalOperation = async ({ files: [file], options }, onProgress) => {
  if (file === undefined) throw new Error('Resizing needs one picture');
  const target =
    options['limit'] === 'most' && typeof options['kilobytes'] === 'number'
      ? options['kilobytes'] * 1000
      : undefined;
  const { type, extension, background } = options['format'] === 'png' ? PNG : JPEG;
  const picture = await decode(file);
  try {
    const plan = resizePlan(picture, resizeOf(options));
    const share = drawableShare(plan.canvas);
    const full = draw(picture, share === 1 ? plan : scaled(plan, share), background);
    let tries = 0;
    const encode = async (scale: number, quality: number) => {
      const canvas = scale === 1 ? full : drawSmaller(full, scale);
      const blob = await encoded(canvas, type, quality);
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
      };
      return { name: resultName(file.name, `-resized.${extension}`), blob, report };
    } finally {
      result.close();
    }
  } finally {
    picture.close();
  }
};

function resizeOf({ size, fit, width, height }: OptionValues): Resize {
  if (size !== 'exact' || typeof width !== 'number' || typeof height !== 'number') {
    return { type: 'keep' };
  }
  return { type: fit === 'crop' ? 'crop' : 'fit', width, height };
}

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

function drawSmaller(full: HTMLCanvasElement, scale: number): HTMLCanvasElement {
  const width = Math.max(1, Math.round(full.width * scale));
  const height = Math.max(1, Math.round(full.height * scale));
  return draw(full, {
    canvas: { width, height },
    from: [0, 0, full.width, full.height],
    to: [0, 0, width, height],
  });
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

/** Of an address that holds its data itself, "data:image/png;base64,...". */
function blobOf(address: string): Blob {
  const [head = '', data = ''] = address.split(',', 2);
  const text = atob(data);
  const bytes = new Uint8Array(text.length);
  for (let at = 0; at < text.length; at++) bytes[at] = text.charCodeAt(at);
  return new Blob([bytes], { type: /^data:([^;]+)/.exec(head)?.[1] ?? '' });
}
