import { fork } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { withNumbersReadAgain } from '../../../apps/tool-frame/src/recognise/numbers.ts';
import { DPI, evenLight, greyOf } from '../../../apps/tool-frame/src/recognise/picture.ts';
import { typedText } from '../../../apps/tool-frame/src/recognise/page.ts';
import { Tesseract } from '../../../apps/tool-frame/src/recognise/tesseract.ts';
import { unreadShare } from '../../../apps/tool-frame/src/recognise/unread.ts';
import { kept, pageIn, pages, sourceBox, states } from './pages.mjs';

/**
 * Reads every page of the study in every state once, and keeps what the engine said: the slow part. What
 * readers of digits make of it is counted by "judge.mjs", as often as needed.
 *
 *   node scripts/spikes/digits/read.mjs [now|script|best|scriptbest]
 */
const PROCESSES = 5;
const [, , data = 'now', part] = process.argv;
export const variants = {
  now: undefined,
  script: 'script-fast/Arabic',
  scriptbest: 'script-best/Arabic',
  best: 'ara-best/ara',
};

export const fileOf = (variant, { id }, state) =>
  path.join(kept('read', variant), `${id}-${state}.json`);
export const pictureOf = ({ id }, state) => path.join(kept('pictures'), `${id}-${state}.gz`);

async function engineOf(variant) {
  const require = createRequire(
    new URL('../../../apps/tool-frame/src/recognise/node.ts', import.meta.url),
  );
  const start = require('tesseract.js-core/tesseract-core-simd-lstm.js');
  const core = await start({ print() {}, printErr() {} });
  const packed = (code) => ({
    code,
    data: gunzipSync(
      readFileSync(
        require.resolve(`@tesseract.js-data/${code}/4.0.0_best_int/${code}.traineddata.gz`),
      ),
    ),
  });
  const file = variants[variant];
  const own = file
    ? {
        code: path.basename(file),
        data: readFileSync(
          path.join(kept('models', path.dirname(file)), `${path.basename(file)}.traineddata`),
        ),
      }
    : packed('ara');
  return new Tesseract(core, [own], packed('fra'));
}

if (process.argv[1] === import.meta.filename) {
  if (part === undefined)
    await Promise.all(
      Array.from({ length: PROCESSES }, (_, at) => {
        const child = fork(import.meta.filename, [data, String(at)]);
        return new Promise((resolve, reject) => {
          child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('A part failed'))));
        });
      }),
    );
  else {
    const engine = await engineOf(data);
    const mine = pages.filter((_, at) => at % PROCESSES === Number(part));
    for (const page of mine)
      for (const state of states) {
        const file = fileOf(data, page, state);
        if (existsSync(file)) continue;
        const { size, drawn, words } = await pageIn(page, state);
        const grey = greyOf(drawn);
        const even = evenLight(grey, DPI);
        // As "read-page.ts" does it.
        const attempt = (picture) => {
          const { slant, lines } = engine.read(picture, DPI);
          const boxes = lines
            .flatMap((line) => line.words.filter(({ text }) => typedText(text) !== ''))
            .map(({ bbox }) => [bbox.x0, bbox.y0, bbox.x1, bbox.y1]);
          return { slant, lines, unread: unreadShare(even, { dpi: DPI, slant, boxes }) };
        };
        let best = attempt(grey);
        if (best.unread > 0.25) {
          const second = attempt(even);
          if (second.unread < best.unread) best = second;
        }
        const { lines, slant, unread } = best;
        const twice = withNumbersReadAgain(lines, { picture: even, slant }, (cut) =>
          engine.readNumber(cut, DPI),
        );
        const { width, height } = even;
        // Of each word also where it stands on the page as it was, to be held against what is there.
        const placed = (all) =>
          all.map((line) => ({
            ...line,
            words: line.words.map((word) => {
              const { x0, y0, x1, y1 } = word.bbox;
              return { ...word, source: sourceBox(state, even, slant, [x0, y0, x1, y1]) };
            }),
          }));
        if (data === 'now')
          writeFileSync(pictureOf(page, state), gzipSync(even.dots, { level: 1 }));
        writeFileSync(
          file,
          JSON.stringify({
            size,
            width,
            height,
            slant,
            unread,
            words,
            lines: placed(lines),
            twice: placed(twice),
          }),
        );
      }
  }
}
