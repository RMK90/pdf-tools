import { EngineError, type EngineCalls, type OnProgress } from './engine.ts';

/** The engine as tools see it: the same calls, answered by a worker. */
export type RemoteEngine = {
  readonly [Name in keyof EngineCalls]: (
    ...values: Parameters<EngineCalls[Name]>
  ) => Promise<Awaited<ReturnType<EngineCalls[Name]>>>;
};

interface Call {
  readonly id: number;
  readonly name: keyof EngineCalls;
  readonly values: readonly unknown[];
  /** The last value was a function that wants to know the progress. Functions stay with the caller. */
  readonly wantsProgress: boolean;
}

type Answer =
  | { readonly id: number; readonly progress: number }
  | { readonly id: number; readonly result: unknown }
  | { readonly id: number; readonly error: EngineError['code'] };

/** The part of Worker, MessagePort and the worker's own scope that is needed here. */
interface Port {
  postMessage: (message: unknown, transfer: Transferable[]) => void;
  addEventListener: (type: string, listener: (event: Event) => void) => void;
}

/** What the worker knows about the calls it serves. */
export interface Served {
  /** Calls arrived and not yet answered. */
  readonly isBusy: () => boolean;
  /** Settles once every call that arrived so far is answered. */
  readonly idle: () => Promise<void>;
}

/** Answers calls that arrive on a port. The engine may still be loading. */
export function serveEngine(port: Port, engine: EngineCalls | Promise<EngineCalls>): Served {
  // Calls run one after another, in the order they arrived.
  let queue = Promise.resolve();
  let pending = 0;
  port.addEventListener('message', (event) => {
    const data = (event as MessageEvent<Partial<Call>>).data;
    // Other messages on the same port are not calls, see thumbnail-service.ts.
    if (typeof data.name !== 'string') return;
    const { id, name, values, wantsProgress } = data as Call;
    pending++;
    queue = queue.then(async () => {
      try {
        const method = (await engine)[name] as (...values: readonly unknown[]) => unknown;
        let percent = -1;
        const onProgress: OnProgress = (progress) => {
          // Thousands of messages in a row kept every timer of the page waiting in Chromium.
          const now = Math.floor(progress * 100);
          if (now === percent) return;
          percent = now;
          port.postMessage({ id, progress } satisfies Answer, []);
        };
        const result = await method(...values, ...(wantsProgress ? [onProgress] : []));
        port.postMessage({ id, result } satisfies Answer, transferable(result));
      } catch (error) {
        const code = error instanceof EngineError ? error.code : 'engine-failure';
        port.postMessage({ id, error: code } satisfies Answer, []);
      } finally {
        pending--;
      }
    });
  });
  return { isBusy: () => pending > 0, idle: () => queue };
}

/** Moves pixels to the other side instead of copying them. */
function transferable(result: unknown): Transferable[] {
  return typeof result === 'object' &&
    result !== null &&
    'pixels' in result &&
    result.pixels instanceof Uint8ClampedArray
    ? [result.pixels.buffer as ArrayBuffer]
    : [];
}

export function connectEngine(port: Port): RemoteEngine {
  const open = new Map<number, PromiseWithResolvers<unknown> & { onProgress?: OnProgress }>();
  let lastId = 0;
  let isLost = false;

  port.addEventListener('message', (event) => {
    const answer = (event as MessageEvent<Answer>).data;
    if (typeof answer.id !== 'number') return;
    const call = open.get(answer.id);
    if ('progress' in answer) {
      call?.onProgress?.(answer.progress);
      return;
    }
    open.delete(answer.id);
    if ('error' in answer) call?.reject(new EngineError(answer.error));
    else call?.resolve(answer.result);
  });
  port.addEventListener('error', () => {
    for (const call of open.values()) call.reject(new EngineError('engine-failure'));
    open.clear();
  });
  // Its files did not arrive. Nothing will ever answer here.
  port.addEventListener('not-loaded', () => {
    isLost = true;
    for (const call of open.values()) call.reject(new EngineError('not-loaded'));
    open.clear();
  });

  const call =
    (name: keyof EngineCalls) =>
    (...values: readonly unknown[]) => {
      if (isLost) return Promise.reject(new EngineError('not-loaded'));
      const pending = Promise.withResolvers<unknown>();
      const last = values.at(-1);
      const wantsProgress = typeof last === 'function';
      open.set(++lastId, wantsProgress ? { ...pending, onProgress: last as OnProgress } : pending);
      const sent = wantsProgress ? values.slice(0, -1) : values;
      port.postMessage(
        { id: lastId, name, values: sent, wantsProgress } satisfies Call,
        sent.flatMap(transferable),
      );
      return pending.promise;
    };
  return {
    open: call('open'),
    openLike: call('openLike'),
    openDamaged: call('openDamaged'),
    repair: call('repair'),
    compare: call('compare'),
    redact: call('redact'),
    openWithCopies: call('openWithCopies'),
    pageCount: call('pageCount'),
    pageSizes: call('pageSizes'),
    outlinePages: call('outlinePages'),
    assemble: call('assemble'),
    assembleEach: call('assembleEach'),
    partsBySize: call('partsBySize'),
    renderPage: call('renderPage'),
    renderThumbnail: call('renderThumbnail'),
    renderPicture: call('renderPicture'),
    newDocument: call('newDocument'),
    addPicture: call('addPicture'),
    protect: call('protect'),
    unlock: call('unlock'),
    useFonts: call('useFonts'),
    useLineFonts: call('useLineFonts'),
    measureText: call('measureText'),
    drawStamp: call('drawStamp'),
    stampPicture: call('stampPicture'),
    stamp: call('stamp'),
    annotate: call('annotate'),
    formFields: call('formFields'),
    fillForm: call('fillForm'),
    flatten: call('flatten'),
    crop: call('crop'),
    turn: call('turn'),
    contentBoxes: call('contentBoxes'),
    marksOn: call('marksOn'),
    marksFrom: call('marksFrom'),
    drawMarks: call('drawMarks'),
    changeMarks: call('changeMarks'),
    marksGone: call('marksGone'),
    markTwins: call('markTwins'),
    textLines: call('textLines'),
    tryLine: call('tryLine'),
    drawLines: call('drawLines'),
    changeLines: call('changeLines'),
    lookAtLines: call('lookAtLines'),
    properties: call('properties'),
    setProperties: call('setProperties'),
    archive: call('archive'),
    extractText: call('extractText'),
    readText: call('readText'),
    pageToRead: call('pageToRead'),
    textsFrom: call('textsFrom'),
    outline: call('outline'),
    merge: call('merge'),
    save: call('save'),
    compress: call('compress'),
    compressToSize: call('compressToSize'),
    lookAgain: call('lookAgain'),
    inspectFile: call('inspectFile'),
    inspectPages: call('inspectPages'),
    cleanCopy: call('cleanCopy'),
    arabicReport: call('arabicReport'),
    repairArabic: call('repairArabic'),
    textOnPages: call('textOnPages'),
    addTextLayer: call('addTextLayer'),
    documentBlocks: call('documentBlocks'),
    lookForWord: call('lookForWord'),
    stillUnreadable: call('stillUnreadable'),
    toWord: call('toWord'),
    toWordWithLayout: call('toWordWithLayout'),
    lookForTables: call('lookForTables'),
    toExcel: call('toExcel'),
    close: call('close'),
    closeAll: call('closeAll'),
    memoryBytes: call('memoryBytes'),
    // The type below would not say when one is missing.
  } satisfies Record<keyof EngineCalls, unknown> as RemoteEngine;
}
