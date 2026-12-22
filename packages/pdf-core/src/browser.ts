// Declarations of the files the build resolves, for every program that reads this file.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- they declare modules, so there is nothing to import
/// <reference path="./assets.d.ts" />
import workerUrl from './worker.ts?worker&url';
import wasmUrl from 'mupdf/wasm?url';
import type { EngineSession } from './index.ts';
import { connectEngine } from './remote.ts';
import { connectThumbnails } from './thumbnail-service.ts';
import type { EngineLoad, WorkerCompiled, WorkerStart } from './worker-messages.ts';

/**
 * What every worker needs, kept once it has been fetched. A worker stopped by a cancel is replaced
 * from memory, so the tool keeps working without a network once the engine has loaded.
 */
let script: Promise<string> | undefined;
/** Compiled by the first worker, off the page, and given to every worker after it. */
let wasm: WebAssembly.Module | undefined;
let load: EngineLoad | undefined;

/** How long the first worker took to load the engine. Undefined until it has. */
export const engineLoad = (): EngineLoad | undefined => load;

function keepScript(): Promise<string> {
  // While developing, the worker is many small files that load one another from the server.
  script ??= import.meta.env.DEV
    ? Promise.resolve(workerUrl)
    : fetch(workerUrl)
        .then((response) => response.blob())
        .then(
          (blob) => URL.createObjectURL(blob),
          (error: unknown) => {
            // Try again on the next start, for instance once the network is back.
            script = undefined;
            throw error;
          },
        );
  return script;
}

/** Starts a worker and loads the engine into it. Call it on first use, not on page load. */
export function startEngine(): EngineSession {
  // Calls wait here until the worker exists. Answers and failures come from the worker itself.
  const waiting: [unknown, Transferable[]][] = [];
  const events = new EventTarget();
  const relay = (event: Event) => events.dispatchEvent(new MessageEvent(event.type, event));
  let worker: Worker | undefined;
  let ended = false;

  keepScript().then(
    (url) => {
      if (ended) return;
      worker = new Worker(url, { type: 'module' });
      worker.addEventListener('error', relay);
      worker.addEventListener('message', (event: MessageEvent<Partial<WorkerCompiled>>) => {
        if (event.data.wasm instanceof WebAssembly.Module) {
          wasm ??= event.data.wasm;
          load ??= event.data.load;
        } else relay(event);
      });
      const start: WorkerStart = { wasm: wasm ?? new URL(wasmUrl, location.href).href };
      worker.postMessage(start);
      for (const [message, transfer] of waiting.splice(0)) worker.postMessage(message, transfer);
    },
    () => events.dispatchEvent(new Event('error')),
  );

  const port = {
    postMessage: (message: unknown, transfer: Transferable[]) => {
      if (worker === undefined) waiting.push([message, transfer]);
      else worker.postMessage(message, transfer);
    },
    addEventListener: (type: string, listener: (event: Event) => void) => {
      events.addEventListener(type, listener);
    },
  };
  return {
    engine: connectEngine(port),
    thumbnails: connectThumbnails(port),
    end: () => {
      ended = true;
      worker?.terminate();
    },
  };
}
