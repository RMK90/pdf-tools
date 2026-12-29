import { EngineError } from '@pdf-tools/pdf-core';
import type { RecognisedPage } from '@pdf-tools/reading';
import type { ReaderAnswer, ReaderRequest, ReaderStart } from './messages.ts';
import type { Reader } from './pool.ts';

/** The part of Worker that is needed here. */
export interface WorkerPort {
  readonly postMessage: (message: ReaderStart | ReaderRequest, moved: Transferable[]) => void;
  readonly addEventListener: (
    type: 'message' | 'error' | 'messageerror',
    listener: (event: Event) => void,
  ) => void;
  readonly terminate: () => void;
}

/** How often is looked whether the worker said something, and how many times in vain until it is given up. */
const LOOK_EVERY = 10_000;
const LOOKS = 12;

/** A reader in a worker, which gets ready while the first page is drawn. */
export function connectReader(
  worker: WorkerPort,
  start: ReaderStart,
): Reader & {
  readonly ready: Promise<void>;
} {
  const ready = Promise.withResolvers<undefined>();
  let page: PromiseWithResolvers<RecognisedPage> | undefined;
  let failure: EngineError | undefined;
  let silent = 0;

  const fail = () => {
    if (failure !== undefined) return;
    failure = new EngineError('engine-failure');
    clearInterval(timer);
    worker.terminate();
    ready.reject(failure);
    page?.reject(failure);
  };
  // A browser that needs its memory can end a worker without a word. Looks are counted, and not the time,
  // since a phone that was put away stops both this page and the worker.
  const timer = setInterval(() => {
    if (++silent >= LOOKS) fail();
  }, LOOK_EVERY);
  /** Only while something is expected of the worker. */
  const rest = () => {
    silent = -Infinity;
  };

  // Who only waits for a page hears of it there.
  ready.promise.catch(() => undefined);
  worker.addEventListener('error', fail);
  worker.addEventListener('messageerror', fail);
  worker.addEventListener('message', (event) => {
    const { data } = event as MessageEvent<ReaderAnswer>;
    silent = 0;
    if (data.type === 'failed') fail();
    else if (data.type === 'ready') {
      if (page === undefined) rest();
      ready.resolve(undefined);
    } else if (data.type === 'page') {
      rest();
      page?.resolve(data.page);
      page = undefined;
    }
  });
  worker.postMessage(start, []);

  return {
    ready: ready.promise,
    read(request) {
      if (failure !== undefined) return Promise.reject(failure);
      page = Promise.withResolvers();
      silent = 0;
      worker.postMessage(request, [request.drawn.pixels.buffer]);
      return page.promise;
    },
    end: fail,
  };
}
