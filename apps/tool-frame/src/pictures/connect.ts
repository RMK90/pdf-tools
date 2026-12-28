import { EngineError } from '@pdf-tools/pdf-core';
import {
  PAGE_DECODES,
  type DecodeRequest,
  type PictureAnswer,
  type PictureRequest,
} from './make.ts';
import encoderUrl from './jpeg/encoder.wasm?url';
import workerUrl from './worker.ts?worker&url';

/** Kept once it is loaded, so that the tool goes on without a network. */
let script: Promise<string> | undefined;

/** Loads what the work needs. A picture is ready only after this. */
export async function prepare(): Promise<void> {
  // Also where a worker does the work: it is the second try for pictures that a worker cannot read.
  await Promise.all([import('./on-page.ts'), hasCanvasInWorkers() ? keepScript() : undefined]);
}

let encoder: Promise<ArrayBuffer> | undefined;

/** Our own encoder for JPG, 4 KB. Kept as well. Only tools that write a JPG ask for it. */
export function keepEncoder(): Promise<ArrayBuffer> {
  encoder ??= fetch(encoderUrl)
    .then((response) => {
      if (!response.ok) throw new Error('The encoder did not load');
      return response.arrayBuffer();
    })
    .catch((error: unknown) => {
      encoder = undefined;
      throw error;
    });
  return encoder;
}

export const hasCanvasInWorkers = () => typeof OffscreenCanvas !== 'undefined';

/**
 * Firefox decodes on the page's own thread when a worker asks, which holds the page for 0.2 s with a
 * photograph of 12 megapixels. An image element of the page is decoded apart from it. In Chromium it
 * is the other way round.
 */
const pageDecodes = () => CSS.supports('-moz-appearance', 'none');

export function keepScript(): Promise<string> {
  script ??= import.meta.env.DEV
    ? Promise.resolve(workerUrl)
    : fetch(workerUrl)
        .then((response) => response.blob())
        .then(
          (blob) => URL.createObjectURL(blob),
          (error: unknown) => {
            script = undefined;
            throw error;
          },
        );
  return script;
}

type Ask = (request: PictureRequest) => Promise<PictureAnswer>;

/** Asks the worker, or the page where a worker cannot do it. The worker ends with the job. */
export async function connect(
  signal: AbortSignal,
  { onlyWorker = false }: { readonly onlyWorker?: boolean } = {},
): Promise<Ask> {
  const { answerOnPage, decodeFor } = await import('./on-page.ts');
  const checked = (answer: PictureAnswer) => {
    if ('error' in answer) throw new EngineError(answer.error);
    return answer;
  };
  if (!hasCanvasInWorkers()) return async (request) => checked(await answerOnPage(request));

  const name = pageDecodes() ? PAGE_DECODES : '';
  const worker = new Worker(await keepScript(), { type: 'module', name });
  signal.addEventListener('abort', () => {
    worker.terminate();
  });
  return async (request) => {
    const answer = await new Promise<PictureAnswer>((resolve) => {
      worker.onmessage = ({ data }: MessageEvent<PictureAnswer | DecodeRequest>) => {
        if ('decode' in data) void decodeFor(data);
        else resolve(data);
      };
      worker.onerror = () => {
        resolve({ error: 'engine-failure' });
      };
      worker.postMessage(request);
    });
    // The page may read more kinds of pictures than a worker, and has shown each of them already.
    const isUnread =
      'error' in answer && (answer.error === 'corrupt' || answer.error === 'unsupported-file');
    return checked(isUnread && !onlyWorker ? await answerOnPage(request) : answer);
  };
}
