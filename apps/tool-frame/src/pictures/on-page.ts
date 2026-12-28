import { blobOf } from './data-url.ts';
import { restful } from './rest.ts';
import {
  answer,
  type DecodeRequest,
  type PictureAnswer,
  type PictureRequest,
  type Surface,
} from './make.ts';

/**
 * The same work without a worker, for browsers whose workers have no canvas, and for kinds of
 * pictures that a browser reads only on the page.
 */
const surface: Surface<HTMLCanvasElement> = {
  open: async (file) => {
    const url = URL.createObjectURL(file.slice());
    const image = new Image();
    const close = () => {
      URL.revokeObjectURL(url);
      image.removeAttribute('src');
    };
    image.src = url;
    try {
      await image.decode();
    } catch (error) {
      close();
      throw error;
    }
    return { image, width: image.naturalWidth, height: image.naturalHeight, close };
  },
  canvas: (width, height) => Object.assign(document.createElement('canvas'), { width, height }),
  context: (canvas, colorSpace = 'srgb') =>
    canvas.getContext('2d', { willReadFrequently: true, colorSpace }),
  // "toBlob" waits for an idle moment in Chromium, up to 7 seconds (D-077).
  encode: async (canvas, type, quality) => {
    await new Promise((resolve) => setTimeout(resolve));
    return blobOf(canvas.toDataURL(type, quality));
  },
  rest: restful(),
};

/** Decodes for a worker. The browser does it apart from the page, and moves the result over. */
export async function decodeFor({ decode, port }: DecodeRequest): Promise<void> {
  try {
    const { image, close } = await surface.open(decode);
    const bitmap = await createImageBitmap(image).finally(close);
    port.postMessage(bitmap, [bitmap]);
  } catch {
    port.postMessage(undefined);
  }
}

export const answerOnPage = (request: PictureRequest): Promise<PictureAnswer> =>
  answer(surface, request);
