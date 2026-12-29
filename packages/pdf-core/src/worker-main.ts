import { provideWasm } from './wasm.ts';
import type { ByteSource, EngineCalls, RemoteContent, StampContent } from './engine.ts';
import type { EngineParts } from './more.ts';
import { serveEngine } from './remote.ts';
import { mapFonts } from './text/font-set.ts';
import { readText } from './text/read-text.ts';
import { serveThumbnails } from './thumbnail-service.ts';
import type { EngineLoad, WorkerCompiled, WorkerStart } from './worker-messages.ts';

declare const self: DedicatedWorkerGlobalScope;

export function startWorker(more?: Partial<EngineParts>): void {
  self.addEventListener(
    'message',
    (event: MessageEvent<WorkerStart>) => {
      const { wasm } = event.data;
      provideWasm(
        typeof wasm === 'string'
          ? WebAssembly.compileStreaming(fetch(wasm)).then((compiled) => {
              self.postMessage({ wasm: compiled, load: loadTimes(wasm) } satisfies WorkerCompiled);
              return compiled;
            })
          : wasm,
      );
      const engine = load(more);
      serveThumbnails(self, engine, serveEngine(self, engine), pause);
    },
    { once: true },
  );
}

/** Read once the engine is compiled. */
function loadTimes(url: string): EngineLoad {
  const [entry] = performance.getEntriesByName(url) as PerformanceResourceTiming[];
  if (entry === undefined) return { transfer: 0, compile: 0 };
  return {
    transfer: entry.responseEnd - entry.startTime,
    compile: Math.max(performance.now() - entry.responseEnd, 0),
  };
}

// Imported on demand: the engine needs its WebAssembly module first.
async function load(more: Partial<EngineParts> | undefined): Promise<EngineCalls> {
  const { createMupdfEngine } = await import('./mupdf-engine.ts');
  const engine = createMupdfEngine(more);
  return {
    ...engine,
    open: (file, password) => engine.open(blobSource(file), password),
    readText: (id, onProgress) => readText(engine, id, onProgress),
    openDamaged: (file, password) => engine.openDamaged(blobSource(file), password),
    addPicture: (id, picture, layout) => {
      engine.addPicture(id, picture instanceof Blob ? blobSource(picture) : picture, layout);
    },
    useFonts: (files) => {
      engine.useFonts(mapFonts(files, blobSource));
    },
    drawStamp: (content, fit) => engine.drawStamp(localContent(content), fit),
    stamp: (id, contents, places, onProgress) =>
      engine.stamp(id, contents.map(localContent), places, onProgress),
    lookAgain: (files, like) =>
      engine.lookAgain(
        files.map(({ file, promised }) => ({ source: blobSource(file), promised })),
        like,
      ),
    archive: (files) =>
      engine.archive(files.map(({ name, file }) => ({ name, source: blobSource(file) }))),
  };
}

function localContent(content: RemoteContent): StampContent {
  if (content.type !== 'picture') return content;
  const { picture } = content;
  return { type: 'picture', picture: picture instanceof Blob ? blobSource(picture) : picture };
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

/** Lets messages that have arrived be handled. Faster than a timer, which waits at least 4 ms. */
const channel = new MessageChannel();
function pause(): Promise<void> {
  return new Promise((resolve) => {
    channel.port1.onmessage = () => {
      resolve();
    };
    channel.port2.postMessage(null);
  });
}
