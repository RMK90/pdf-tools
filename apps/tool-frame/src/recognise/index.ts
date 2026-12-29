import type { DocumentId, RemoteEngine } from '@pdf-tools/pdf-core';
import type { RecognisedPage, RecognisedText } from '@pdf-tools/reading';
import { connectReader } from './connect.ts';
import { loadFiles } from './files.ts';
import type { RecogniserLanguage } from './languages.ts';
import { scaleFor } from './picture.ts';
import { poolSize, readPages, type Reader } from './pool.ts';

export type { RecogniserLanguage } from './languages.ts';

export interface ReadOptions {
  /** Counted from 0, in order. */
  readonly pages: readonly number[];
  readonly signal?: AbortSignal | undefined;
  /** After every page, with what was read. Who cancels can keep what was handed over. */
  readonly onPage?: ((done: number, total: number, page: RecognisedPage) => void) | undefined;
}

export interface Recogniser {
  /**
   * Reads pages of an open document. Nothing is fetched from here on. Fails with an EngineError, which
   * holds a code only, or with the reason of the signal.
   */
  readonly read: (
    engine: Pick<RemoteEngine, 'pageSizes' | 'renderPage'>,
    document: DocumentId,
    options: ReadOptions,
  ) => Promise<RecognisedText>;
  readonly end: () => void;
}

/**
 * Loads the engine and the languages, before a file is opened (docs/tools/recognition.md). The first is the
 * language of the page. It is ready once a reader has started, so files that are broken show here.
 */
export async function loadRecogniser(
  languages: readonly RecogniserLanguage[],
): Promise<Recogniser> {
  const { script, start } = await loadFiles(languages);
  const newReader = () => connectReader(new Worker(script, { type: 'module' }), start);
  const first = newReader();
  await first.ready;
  let waiting: Reader | undefined = first;

  return {
    async read(engine, document, options) {
      const sizes = await engine.pageSizes(document);
      const pages = await readPages({
        ...options,
        size: poolSize(thisDevice()),
        start: () => {
          const reader = waiting ?? newReader();
          waiting = undefined;
          return reader;
        },
        draw: async (page) => {
          const size = sizes[page];
          if (size === undefined) throw new RangeError('There is no such page');
          return { page, size, drawn: await engine.renderPage(document, page, scaleFor(size)) };
        },
      });
      return { languages, pages };
    },
    end: () => {
      waiting?.end();
      waiting = undefined;
    },
  };
}

function thisDevice() {
  const { deviceMemory } = navigator as { deviceMemory?: number };
  return {
    processors: navigator.hardwareConcurrency,
    memory: deviceMemory,
    isPhone: matchMedia('(hover: none) and (pointer: coarse)').matches,
  };
}
