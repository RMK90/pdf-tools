import { provideWasm } from './wasm.ts';
import type { ByteSource, EngineCalls } from './engine.ts';
import { serveEngine } from './remote.ts';
import type { WorkerCompiled, WorkerStart } from './worker-messages.ts';

declare const self: DedicatedWorkerGlobalScope;

self.addEventListener(
  'message',
  (event: MessageEvent<WorkerStart>) => {
    const { wasm } = event.data;
    provideWasm(
      typeof wasm === 'string'
        ? WebAssembly.compileStreaming(fetch(wasm)).then((compiled) => {
            self.postMessage({ wasm: compiled } satisfies WorkerCompiled);
            return compiled;
          })
        : wasm,
    );
    serveEngine(self, load());
  },
  { once: true },
);

// Imported on demand: the engine needs its WebAssembly module first.
async function load(): Promise<EngineCalls> {
  const { createMupdfEngine } = await import('./mupdf-engine.ts');
  const engine = createMupdfEngine();
  return { ...engine, open: (file, password) => engine.open(blobSource(file), password) };
}

/** Reads a file piece by piece from disk, so that it is never in memory as a whole. */
function blobSource(blob: Blob): ByteSource {
  const reader = new FileReaderSync();
  return {
    size: blob.size,
    read: (position, length) =>
      new Uint8Array(reader.readAsArrayBuffer(blob.slice(position, position + length))),
  };
}
