import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createWorker, OEM } from 'tesseract.js';
import { chosen, pictures, results, spike } from './pages.mjs';

/**
 * Reads the pictures with tesseract.js 7, the same WebAssembly that a browser runs, from local language
 * data. Every page is kept in spike-files/ocr/results/<variant>/, and is not read again.
 *
 *   node scripts/spikes/ocr/run-tesseract.mjs --variant=standard [--workers=3] [filters of pages.mjs]
 */
const variants = {
  /** What tesseract.js fetches by itself: the best model with whole numbers. */
  standard: {},
  fast: { data: 'fast' },
  best: { data: 'best', worker: 'worker-without-relaxed.cjs' },
  /** One model for all languages in Arabic script, which knows Latin letters too. */
  script: { data: 'fast', langs: { ara: 'Arabic' } },
  scriptbest: { data: 'best', langs: { ara: 'Arabic' }, worker: 'worker-without-relaxed.cjs' },
  both: { langs: { ara: 'ara+eng' } },
  /** The page as one block of text: what tesseract.js does when nobody says anything. */
  oneblock: { psm: '6' },
  /** Tesseract straightens the page itself, from its lines. */
  straight: { options: { rotateAuto: true } },
  /** Pictures of prepare.mjs, with even light, and the same with a straight page. */
  even: { from: `${pictures}-even` },
  evenstraight: { from: `${pictures}-even`, options: { rotateAuto: true } },
};

const name = (process.argv.find((one) => one.startsWith('--variant=')) ?? '=standard').split(
  '=',
)[1];
const count = Number(
  (process.argv.find((one) => one.startsWith('--workers=')) ?? '=3').split('=')[1],
);
const {
  data = 'standard',
  langs = {},
  psm = '3',
  options = {},
  worker: script,
  from,
} = variants[name];
const folder = path.join(results, name);
mkdirSync(folder, { recursive: true });

/** The packages of tesseract.js have the data packed, in one folder for each language. */
const tessdata = path.join(spike, 'tessdata');
mkdirSync(path.join(tessdata, 'standard'), { recursive: true });
for (const lang of ['ara', 'eng', 'spa']) {
  const packed = `node_modules/@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`;
  const file = path.join(tessdata, 'standard', `${lang}.traineddata`);
  if (!existsSync(file))
    writeFileSync(file, gunzipSync(readFileSync(path.join(import.meta.dirname, packed))));
}

export const wordOf = ({ text, confidence, bbox }) => ({
  text,
  confidence: Math.round(confidence),
  box: [bbox.x0, bbox.y0, bbox.x1, bbox.y1],
});

const queue = chosen().filter(({ id }) => !existsSync(path.join(folder, `${id}.json`)));
console.log(`${name}: ${queue.length} pictures to read`);
await Promise.all(
  Array.from({ length: Math.min(count, queue.length) }, async () => {
    let [worker, lang] = [undefined, undefined];
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
      const { page, dpi, state, id } = next;
      const wanted = langs[page.lang] ?? page.lang;
      if (wanted !== lang) {
        await worker?.terminate();
        worker = await createWorker(wanted, OEM.LSTM_ONLY, {
          langPath: path.join(tessdata, data),
          gzip: false,
          cacheMethod: 'none',
          ...(script && { workerPath: path.join(import.meta.dirname, script) }),
        });
        lang = wanted;
      }
      await worker.setParameters({
        tessedit_pageseg_mode: psm,
        user_defined_dpi: String(dpi),
      });
      const picture = from
        ? path.join(from, `${id}.png`)
        : path.join(pictures, `${id}.${state === 'clean' ? 'png' : 'jpg'}`);
      const read = await worker.recognize(picture, options, { text: true, blocks: true });
      const lines = (read.data.blocks ?? []).flatMap(({ paragraphs }) =>
        paragraphs.flatMap((paragraph) =>
          paragraph.lines.map((line) => ({
            baseline: line.baseline,
            words: line.words.map(wordOf),
          })),
        ),
      );
      const { text, confidence, rotateRadians } = read.data;
      writeFileSync(
        path.join(folder, `${id}.json`),
        JSON.stringify({ text, confidence, rotateRadians, lines }),
      );
    }
    await worker?.terminate();
  }),
);
