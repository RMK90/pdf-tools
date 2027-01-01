import { EngineError } from '@pdf-tools/pdf-core';
import type { RecognisedPage } from '@pdf-tools/reading';
import type { ReaderAnswer, ReaderRequest, ReaderStart } from './messages.ts';
import { PageTakesTooLong, type Reader } from './pool.ts';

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
  let page:
    (PromiseWithResolvers<RecognisedPage> & { readonly mostTime: () => number }) | undefined;
  let failure: Error | undefined;
  let isReady = false;
  let silent = 0;
  /** Looks since the page was begun. */
  let looks = 0;

  const end = (error: Error) => {
    if (failure !== undefined) return;
    failure = error;
    clearInterval(timer);
    worker.terminate();
    ready.reject(failure);
    page?.reject(failure);
  };
  const fail = () => {
    end(new EngineError('engine-failure'));
  };
  // A browser that needs its memory can end a worker without a word. Looks are counted, and not the time,
  // since a phone that was put away stops both this page and the worker.
  const timer = setInterval(() => {
    silent++;
    looks++;
    const isLost = silent >= LOOKS;
    if (!isReady || page === undefined) {
      if (isLost) fail();
    } else if (isLost || looks * LOOK_EVERY > page.mostTime()) end(new PageTakesTooLong());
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
      isReady = true;
      looks = 0;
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
    read(request, mostTime = () => Infinity) {
      if (failure !== undefined) return Promise.reject(failure);
      page = { ...Promise.withResolvers<RecognisedPage>(), mostTime };
      silent = 0;
      looks = 0;
      worker.postMessage(request, [request.drawn.pixels.buffer]);
      return page.promise;
    },
    end: fail,
  };
}
