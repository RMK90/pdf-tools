import { EngineError, type EngineCalls } from './engine.ts';

/** The engine as tools see it: the same calls, answered by a worker. */
export type RemoteEngine = {
  readonly [Name in keyof EngineCalls]: (
    ...values: Parameters<EngineCalls[Name]>
  ) => Promise<ReturnType<EngineCalls[Name]>>;
};

interface Call {
  readonly id: number;
  readonly name: keyof EngineCalls;
  readonly values: readonly unknown[];
}

type Answer =
  | { readonly id: number; readonly result: unknown }
  | { readonly id: number; readonly error: EngineError['code'] };

/** The part of Worker, MessagePort and the worker's own scope that is needed here. */
interface Port {
  postMessage: (message: unknown, transfer: Transferable[]) => void;
  addEventListener: (type: string, listener: (event: Event) => void) => void;
}

/** Answers calls that arrive on a port. The engine may still be loading. */
export function serveEngine(port: Port, engine: EngineCalls | Promise<EngineCalls>): void {
  // Calls run one after another, in the order they arrived.
  let queue = Promise.resolve();
  port.addEventListener('message', (event) => {
    const { id, name, values } = (event as MessageEvent<Call>).data;
    queue = queue.then(async () => {
      try {
        const method = (await engine)[name] as (...values: readonly unknown[]) => unknown;
        const result = await method(...values);
        port.postMessage({ id, result } satisfies Answer, transferable(result));
      } catch (error) {
        const code = error instanceof EngineError ? error.code : 'engine-failed';
        port.postMessage({ id, error: code } satisfies Answer, []);
      }
    });
  });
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
  const open = new Map<number, PromiseWithResolvers<unknown>>();
  let lastId = 0;

  port.addEventListener('message', (event) => {
    const answer = (event as MessageEvent<Answer>).data;
    const call = open.get(answer.id);
    open.delete(answer.id);
    if ('error' in answer) call?.reject(new EngineError(answer.error));
    else call?.resolve(answer.result);
  });
  port.addEventListener('error', () => {
    for (const call of open.values()) call.reject(new EngineError('engine-failed'));
    open.clear();
  });

  const call =
    (name: keyof EngineCalls) =>
    (...values: readonly unknown[]) => {
      const pending = Promise.withResolvers<unknown>();
      open.set(++lastId, pending);
      port.postMessage({ id: lastId, name, values } satisfies Call, []);
      return pending.promise;
    };
  return {
    open: call('open'),
    pageCount: call('pageCount'),
    renderPage: call('renderPage'),
    extractText: call('extractText'),
    merge: call('merge'),
    save: call('save'),
    close: call('close'),
    closeAll: call('closeAll'),
    memoryBytes: call('memoryBytes'),
  } as RemoteEngine;
}
