import { startEngine } from '@pdf-tools/pdf-core/browser';
import type { RecognisedText } from '@pdf-tools/reading';
import { loadRecogniser, type Recogniser, type RecogniserLanguage } from './index.ts';

declare global {
  /** For "e2e/recognise.spec.ts" and the timing script. */
  var recogniseLab: {
    /** Loads both engines, before a file is chosen. */
    load: (languages: readonly RecogniserLanguage[]) => Promise<void>;
    /** Reads the file that was chosen. "times" reads the whole file so often, as one longer file. */
    read: (options?: { readonly times?: number }) => Promise<RecognisedText>;
    cancel: () => void;
    /** Pages that were read so far, of all. */
    progress: (readonly [done: number, total: number])[];
  };
}

/** A page for trying text recognition. It is built for tests alone and is no part of the site. */
let engine: ReturnType<typeof startEngine> | undefined;
let recogniser: Recogniser | undefined;
let cancel = new AbortController();

globalThis.recogniseLab = {
  progress: [],
  async load(languages) {
    recogniser?.end();
    engine ??= startEngine();
    [recogniser] = await Promise.all([loadRecogniser(languages), engine.engine.memoryBytes()]);
  },
  async read({ times = 1 } = {}) {
    const file = document.querySelector('input')?.files?.[0];
    if (file === undefined || engine === undefined || recogniser === undefined)
      throw new Error('Load first, then choose a file');
    cancel = new AbortController();
    const { engine: pdf } = engine;
    const document_ = await pdf.open(file);
    const count = await pdf.pageCount(document_);
    const long = await pdf.assemble(
      Array.from({ length: count * times }, (_, at) => ({ document: document_, page: at % count })),
    );
    const progress: (readonly [number, number])[] = [];
    globalThis.recogniseLab.progress = progress;
    try {
      return await recogniser.read(pdf, long, {
        pages: Array.from({ length: count * times }, (_, page) => page),
        signal: cancel.signal,
        onPage: (done, total) => progress.push([done, total]),
      });
    } finally {
      await pdf.closeAll();
    }
  },
  cancel() {
    cancel.abort();
  },
};
