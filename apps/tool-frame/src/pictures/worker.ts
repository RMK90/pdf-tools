import {
  answer,
  PAGE_DECODES,
  type DecodeRequest,
  type PictureAnswer,
  type PictureRequest,
  type Surface,
} from './make.ts';

/** The types of this app are those of a page, which has no name for what a worker runs in. */
declare const self: {
  readonly name: string;
  addEventListener(type: 'message', listener: (event: MessageEvent<PictureRequest>) => void): void;
  postMessage(message: PictureAnswer): void;
  postMessage(message: DecodeRequest, moved: Transferable[]): void;
};

function decodedByPage(file: Blob): Promise<ImageBitmap> {
  const { port1, port2 } = new MessageChannel();
  return new Promise((resolve, reject) => {
    port1.onmessage = ({ data }: MessageEvent<ImageBitmap | undefined>) => {
      port1.close();
      if (data === undefined) reject(new Error('The page cannot read it either'));
      else resolve(data);
    };
    self.postMessage({ decode: file, port: port2 }, [port2]);
  });
}

const surface: Surface<OffscreenCanvas> = {
  open: async (file) => {
    const image = await (self.name === PAGE_DECODES
      ? decodedByPage(file)
      : // Upright, as the camera was held.
        createImageBitmap(file, { imageOrientation: 'from-image' }));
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
  context: (canvas, colorSpace = 'srgb') =>
    canvas.getContext('2d', { willReadFrequently: true, colorSpace }),
  encode: (canvas, type, quality) =>
    canvas.convertToBlob({ type, ...(quality === undefined ? {} : { quality }) }),
};

self.addEventListener('message', (event: MessageEvent<PictureRequest>) => {
  void answer(surface, event.data).then((message) => {
    self.postMessage(message);
  });
});
