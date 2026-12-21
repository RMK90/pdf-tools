import type { ByteSource, EngineCalls } from './engine.ts';
import { serveEngine } from './remote.ts';

declare const self: DedicatedWorkerGlobalScope;

// Imported on demand: the engine takes a while to load, and calls that arrive before a worker
// listens for them would be lost.
serveEngine(self, load());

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
