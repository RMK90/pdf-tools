// Declarations of the files the build resolves, for every program that reads this file.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- they declare modules, so there is nothing to import
/// <reference path="./assets.d.ts" />
import workerUrl from './worker.ts?worker&url';
import moreWorkerUrl from './worker-more.ts?worker&url';
import textWorkerUrl from './worker-text.ts?worker&url';
import arabicFont from '@expo-google-fonts/vazirmatn/400Regular/Vazirmatn_400Regular.ttf?url';
import latinFont from '@expo-google-fonts/noto-sans/400Regular/NotoSans_400Regular.ttf?url';
import arabicBoldFont from '@expo-google-fonts/vazirmatn/700Bold/Vazirmatn_700Bold.ttf?url';
import latinBoldFont from '@expo-google-fonts/noto-sans/700Bold/NotoSans_700Bold.ttf?url';
import wasmUrl from 'mupdf/wasm?url';
import type { EngineSession, FontSet } from './index.ts';
import { fetchWhole, isWholeFont, signOfLife, watchQuiet } from './load-file.ts';
import { connectEngine } from './remote.ts';
import { connectThumbnails } from './thumbnail-service.ts';
import type { EngineLoad, WorkerSays, WorkerStart } from './worker-messages.ts';

/**
 * What every worker needs, kept once it has been fetched. A worker stopped by a cancel is replaced
 * from memory, so the tool keeps working without a network once the engine has loaded.
 */
const scripts = new Map<string, Promise<string>>();
/** Compiled by the first worker, off the page, and given to every worker after it. */
let wasm: WebAssembly.Module | undefined;
let load: EngineLoad | undefined;

/** How long the first worker took to load the engine. Undefined until it has. */
export const engineLoad = (): EngineLoad | undefined => load;

const fonts = new Map<string, Promise<Blob>>();

/** Once is enough. A font that did not load is asked for again. */
function font(url: string): Promise<Blob> {
  const known = fonts.get(url);
  if (known !== undefined) return known;
  const loading = fetchWhole(url, isWholeFont);
  fonts.set(url, loading);
  loading.catch(() => fonts.delete(url));
  return loading;
}

/** The fonts for "useFonts". Only tools that write text load them. */
export async function textFonts(): Promise<FontSet<Blob>> {
  const [arabic, latin] = await Promise.all([font(arabicFont), font(latinFont)]);
  return { arabic, latin };
}

/** With bold, twice as much to load. Only for tools that offer it. */
export async function boldTextFonts(): Promise<Required<FontSet<Blob>>> {
  const [regular, arabicBold, latinBold] = await Promise.all([
    textFonts(),
    font(arabicBoldFont),
    font(latinBoldFont),
  ]);
  return { ...regular, arabicBold, latinBold };
}

function keepScript(source: string): Promise<string> {
  // While developing, the worker is many small files that load one another from the server.
  if (import.meta.env.DEV) return Promise.resolve(source);
  const known = scripts.get(source);
  if (known !== undefined) return known;
  const script = fetchWhole(source).then((blob) => URL.createObjectURL(blob));
  scripts.set(source, script);
  // Try again on the next start, for instance once the network is back.
  script.catch(() => scripts.delete(source));
  return script;
}

/**
 * What a worker can do. Every one has what "small" has. "more" also compares, redacts, inspects and
 * repairs Arabic, and "text" writes text layers and reads the blocks of a document.
 */
export type EngineKind = 'small' | 'more' | 'text';
const workerUrls = { small: workerUrl, more: moreWorkerUrl, text: textWorkerUrl };

/**
 * Starts a worker and loads the engine into it. Call it on first use, not on page load. A worker that only one
 * tool has comes by its address.
 */
export function startEngine(
  kind: EngineKind | { readonly worker: string } = 'small',
): EngineSession {
  /** Calls wait here until the worker has the engine, so that a second worker can take them over. */
  let waiting: [unknown, Transferable[]][] | undefined = [];
  const events = new EventTarget();
  const relay = (event: Event) => events.dispatchEvent(new MessageEvent(event.type, event));
  let worker: Worker | undefined;
  let stopWatching = () => {};
  let ended = false;

  const stop = () => {
    stopWatching();
    worker?.terminate();
    worker = undefined;
  };
  const notLoaded = () => {
    if (!ended) events.dispatchEvent(new Event('not-loaded'));
  };

  const start = (again: boolean) => {
    const source = typeof kind === 'string' ? workerUrls[kind] : kind.worker;
    keepScript(source).then((url) => {
      if (ended) return;
      const current = new Worker(url, { type: 'module' });
      worker = current;
      /** The file did not come, or came broken. Asked for once more by itself. */
      const failed = () => {
        stop();
        if (again) notLoaded();
        else start(true);
      };
      let runs = false;
      current.addEventListener('error', (event) => {
        if (runs) {
          relay(event);
          return;
        }
        // The script itself is broken, so the one that was kept is of no use.
        scripts.delete(source);
        failed();
      });
      current.addEventListener('message', (event: MessageEvent<Partial<WorkerSays>>) => {
        const says = event.data;
        if (says.start === undefined) {
          relay(event);
          return;
        }
        runs = true;
        // What it says of the last bytes can come after it has begun to work.
        if (waiting === undefined) return;
        stopWatching();
        if (says.start === 'loading') {
          signOfLife();
          stopWatching = watchQuiet(failed);
        } else if (says.start === 'not-loaded') {
          failed();
        } else if (says.start === 'ready') {
          const { compiled } = says as Extract<WorkerSays, { start: 'ready' }>;
          wasm ??= compiled?.wasm;
          load ??= compiled?.load;
          const calls = waiting;
          waiting = undefined;
          for (const [message, transfer] of calls) current.postMessage(message, transfer);
        }
      });
      const message: WorkerStart = { wasm: wasm ?? new URL(wasmUrl, location.href).href, again };
      current.postMessage(message);
    }, notLoaded);
  };
  start(false);

  const port = {
    postMessage: (message: unknown, transfer: Transferable[]) => {
      if (waiting === undefined) worker?.postMessage(message, transfer);
      else waiting.push([message, transfer]);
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
      stop();
    },
  };
}
