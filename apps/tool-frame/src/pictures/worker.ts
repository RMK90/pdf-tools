import { answer, type PictureAnswer, type PictureRequest, type Surface } from './make.ts';

/** The types of this app are those of a page, which has no name for what a worker runs in. */
declare const self: {
  addEventListener(type: 'message', listener: (event: MessageEvent<PictureRequest>) => void): void;
  postMessage(message: PictureAnswer): void;
};

const surface: Surface<OffscreenCanvas> = {
  open: async (file) => {
    // Upright, as the camera was held.
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
    return {
      image,
      width: image.width,
      height: image.height,
      close: () => {
        image.close();
      },
    };
  },
  canvas: (width, height) => new OffscreenCanvas(width, height),
  context: (canvas) => canvas.getContext('2d', { willReadFrequently: true }),
  encode: (canvas, type, quality) =>
    canvas.convertToBlob({ type, ...(quality === undefined ? {} : { quality }) }),
};

self.addEventListener('message', (event: MessageEvent<PictureRequest>) => {
  void answer(surface, event.data).then((message) => {
    self.postMessage(message);
  });
});
