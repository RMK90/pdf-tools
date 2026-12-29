import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';
import { withEasternNumbers } from '../../../apps/tool-frame/src/recognise/digits.ts';
import { kept, pages, store } from './pages.mjs';
import { fileOf, pictureOf } from './read.mjs';

/**
 * How long the two readers of digits take in a browser on a phone: Chromium with a processor four times
 * slower, which it offers for pages, on one thread. Alone on the computer, after "read.mjs":
 *
 *   node scripts/spikes/digits/time.mjs
 */
const PORT = 4521;
const CUTS = 60;
const app = path.join(import.meta.dirname, '../../../apps/tool-frame');
const ort = path.join(import.meta.dirname, 'node_modules/onnxruntime-web/dist');

/** What is looked at on real pages: how many pictures a page has, and some of them. */
const cuts = [];
const counts = {};
for (const page of pages.filter(({ id }) =>
  /^(a76-(5|10|20)|ca-(20|41|55)|cb-(20|41)|constitution-3)$/.test(id),
)) {
  const { width, height, slant, lines } = JSON.parse(
    readFileSync(fileOf('now', page, 'clean'), 'utf8'),
  );
  const picture = { width, height, dots: gunzipSync(readFileSync(pictureOf(page, 'clean'))) };
  let count = 0;
  withEasternNumbers(lines, { picture, slant }, (cut, line) => {
    count++;
    cuts.push({ ...cut, dots: Buffer.from(cut.dots).toString('base64'), line });
    return [];
  });
  counts[page.id] = count;
}
const chosen = Array.from({ length: CUTS }, (_, at) => cuts[Math.floor((at * cuts.length) / CUTS)]);

const { build } = await import('vite').catch(
  () => import(`file://${app}/node_modules/vite/dist/node/index.js`),
);
const entry = path.join(kept('built'), 'entry.ts');
const own = path.join(app, 'src/recognise').replaceAll('\\', '/');
writeFileSync(
  entry,
  `export { seenIn, unpackedNet } from '${own}/digit-net.ts';
export { stripOf } from '${own}/digit-strip.ts';
export { digitWeights } from '${own}/digit-weights.ts';
`,
);
const { output } = await build({
  configFile: false,
  logLevel: 'error',
  root: path.dirname(entry),
  build: { write: false, lib: { entry, formats: ['es'], fileName: 'own' } },
}).then((made) => (Array.isArray(made) ? made[0] : made));

const files = {
  '/': ['text/html', '<!doctype html><title>Time</title>'],
  '/own.js': ['text/javascript', output[0].code],
  '/ort.mjs': ['text/javascript', readFileSync(path.join(ort, 'ort.wasm.min.mjs'))],
  '/ort-wasm-simd-threaded.mjs': [
    'text/javascript',
    readFileSync(path.join(ort, 'ort-wasm-simd-threaded.mjs')),
  ],
  '/ort-wasm-simd-threaded.wasm': [
    'application/wasm',
    readFileSync(path.join(ort, 'ort-wasm-simd-threaded.wasm')),
  ],
  '/model': [
    'application/octet-stream',
    readFileSync(path.join(store, 'models/paddle/inference.onnx')),
  ],
};
const server = createServer((request, response) => {
  const [type, body] = files[request.url] ?? ['text/plain', ''];
  response.setHeader('content-type', type).end(body);
}).listen(PORT);

const browser = await chromium.launch({ channel: 'chromium' });
try {
  const page = await browser.newPage();
  await page.goto(`http://localhost:${PORT}/`);
  const session = await page.context().newCDPSession(page);
  const rows = {};
  for (const slowdown of [1, 4]) {
    await session.send('Emulation.setCPUThrottlingRate', { rate: slowdown });
    const { ours, paddle, load } = await page.evaluate(async (list) => {
      const now = () => performance.now();
      const pictures = list.map(({ dots, ...cut }) => ({
        ...cut,
        dots: Uint8Array.from(atob(dots), (one) => one.charCodeAt(0)),
      }));
      const { seenIn, unpackedNet, stripOf, digitWeights } = await import('/own.js');
      const net = unpackedNet(digitWeights);
      const each = (work) => (now() - work) / pictures.length;
      for (const cut of pictures) seenIn(net, stripOf(cut, cut.line));
      let start = now();
      for (const cut of pictures) seenIn(net, stripOf(cut, cut.line));
      const ours = each(start);
      const ort = await import('/ort.mjs');
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = '/';
      ort.env.logLevel = 'error';
      start = now();
      const model = await ort.InferenceSession.create('/model');
      const load = now() - start;
      const run = async ({ width, height }) => {
        const wide = Math.max(48, Math.round((width * 48) / height));
        const input = new ort.Tensor('float32', new Float32Array(3 * 48 * wide), [1, 3, 48, wide]);
        await model.run({ [model.inputNames[0]]: input });
      };
      await run(pictures[0]);
      start = now();
      for (const cut of pictures) await run(cut);
      return { ours, paddle: each(start), load };
    }, chosen);
    rows[slowdown === 1 ? 'computer' : 'phone, four times slower'] = {
      'ours, ms a picture': ours.toFixed(2),
      'PP-OCRv5, ms a picture': paddle.toFixed(1),
      'PP-OCRv5 starts, s': (load / 1000).toFixed(1),
    };
  }
  console.table(rows);
  console.log('Pictures looked at on a page:', counts);
} finally {
  await browser.close();
  server.close();
}
