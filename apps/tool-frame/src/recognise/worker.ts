import start from 'tesseract.js-core/tesseract-core-simd-lstm.js';
import { drawnLines } from './drawn-lines.ts';
import type { PackedLanguage, ReaderAnswer, ReaderRequest, ReaderStart } from './messages.ts';
import { readPage } from './read-page.ts';
import { Tesseract } from './tesseract.ts';

/** The types of this app are those of a page, which has no name for what a worker runs in. */
declare const self: {
  onmessage: ((event: MessageEvent<ReaderStart | ReaderRequest>) => void) | null;
  postMessage(message: ReaderAnswer): void;
};

/**
 * Reads pages with Tesseract. All it needs comes with the first message, and it asks for nothing. Whatever
 * goes wrong, only that something did is said: a message of the engine could quote the page.
 */
let engine: Promise<{ tesseract: Tesseract; language: string }> | undefined;

self.onmessage = ({ data }) => void answer(data);

async function answer(data: ReaderStart | ReaderRequest) {
  try {
    if ('core' in data) {
      engine = load(data);
      await engine;
      self.postMessage({ type: 'ready' });
    } else if (engine !== undefined) {
      const { tesseract, language } = await engine;
      const linesOf = __SCAN_TABLES__ ? drawnLines : undefined;
      self.postMessage({ type: 'page', page: readPage(tesseract, data, language, linesOf) });
    }
  } catch {
    self.postMessage({ type: 'failed' });
  }
}

async function load({ core, languages, numbers, language }: ReaderStart) {
  const quiet = () => undefined;
  let last = 0;
  const wasm = await WebAssembly.compile(await core.arrayBuffer());
  const [compiled, ...data] = await Promise.all([
    start({
      print: quiet,
      printErr: quiet,
      TesseractProgress: () => {
        if (performance.now() - last < 1000) return;
        last = performance.now();
        self.postMessage({ type: 'alive' });
      },
      instantiateWasm: (imports, done) => {
        void WebAssembly.instantiate(wasm, imports).then((instance) => {
          done(instance, wasm);
        });
        return {};
      },
    }),
    ...languages.map(unpacked),
  ]);
  const own =
    numbers && (data.find(({ code }) => code === numbers.code) ?? (await unpacked(numbers)));
  return { tesseract: new Tesseract(compiled, data, own), language };
}

/** The packages have their data packed. A host that serves such files unpacked does no harm. */
async function unpacked({ code, file }: PackedLanguage) {
  const [first, second] = await file.slice(0, 2).bytes();
  const isPacked = first === 0x1f && second === 0x8b;
  const stream = isPacked
    ? file.stream().pipeThrough(new DecompressionStream('gzip'))
    : file.stream();
  return { code, data: new Uint8Array(await new Response(stream).arrayBuffer()) };
}
