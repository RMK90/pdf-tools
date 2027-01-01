import { provideWasm } from './wasm.ts';
import type { ByteSource, EngineCalls, RemoteContent, StampContent } from './engine.ts';
import type { EngineParts } from './more.ts';
import { serveEngine } from './remote.ts';
import { mapLineFonts } from './text/line-font-set.ts';
import { mapFonts } from './text/font-set.ts';
import { readText } from './text/read-text.ts';
import { serveThumbnails } from './thumbnail-service.ts';
import { readAll } from './load-file.ts';
import type { EngineLoad, WorkerSays, WorkerStart } from './worker-messages.ts';

declare const self: DedicatedWorkerGlobalScope;

export function startWorker(more?: Partial<EngineParts>): void {
  self.addEventListener(
    'message',
    (event: MessageEvent<WorkerStart>) => {
      const { wasm, again = false } = event.data;
      if (typeof wasm === 'string') {
        fetchEngine(wasm, again).then(
          (compiled) => {
            provideWasm(compiled);
            say({ start: 'ready', compiled: { wasm: compiled, load: loadTimes(wasm) } });
          },
          // The page ends this worker, and with it all that waits for the engine here.
          () => {
            say({ start: 'not-loaded' });
          },
        );
      } else {
        provideWasm(wasm);
        say({ start: 'ready' });
      }
      const engine = load(more);
      serveThumbnails(self, engine, serveEngine(self, engine), pause);
    },
    { once: true },
  );
}

const say = (message: WorkerSays) => {
  self.postMessage(message);
};

/** The page needs to hear that something arrives, not of every piece. In ms. */
const SAYS_EVERY = 500;

/** Compiled while it arrives. A copy of the stream only tells that it does. */
async function fetchEngine(url: string, again: boolean): Promise<WebAssembly.Module> {
  say({ start: 'loading' });
  const response = await fetch(url, { cache: again ? 'reload' : 'default' });
  let said = 0;
  const arriving = readAll(response.clone().body, () => {
    if (performance.now() - said < SAYS_EVERY) return;
    said = performance.now();
    say({ start: 'loading' });
  });
  arriving.then(
    () => {
      say({ start: 'arrived' });
    },
    // Compiling fails then too.
    () => undefined,
  );
  return WebAssembly.compileStreaming(response);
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
    openLike: (file, like) => engine.openLike(blobSource(file), like),
    readText: (id, onProgress) => readText(engine, id, onProgress),
    openDamaged: (file, password) => engine.openDamaged(blobSource(file), password),
    addPicture: (id, picture, layout) => {
      engine.addPicture(id, picture instanceof Blob ? blobSource(picture) : picture, layout);
    },
    useFonts: (files) => {
      engine.useFonts(mapFonts(files, blobSource));
    },
    useLineFonts: (files) => {
      engine.useLineFonts(mapLineFonts(files, blobSource));
    },
    drawStamp: (content, fit) => engine.drawStamp(localContent(content), fit),
    stampPicture: (content, scale) => engine.stampPicture(localContent(content), scale),
    stamp: (id, contents, places, onProgress) =>
      engine.stamp(id, contents.map(localContent), places, onProgress),
    annotate: (id, contents, annotations, onProgress) =>
      engine.annotate(id, contents.map(localContent), annotations, onProgress),
    lookAgain: (files, like) =>
      engine.lookAgain(
        files.map(({ file, promised }) => ({ source: blobSource(file), promised })),
        like,
      ),
    lookAtLines: (id, finished, pages, drawn, onProgress) =>
      engine.lookAtLines(id, blobSource(finished), pages, drawn, onProgress),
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
