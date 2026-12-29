import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { openPage, serve } from './browser.mjs';
import { chosen, results } from './pages.mjs';
import { inRows, readingOrder } from './visual.ts';

/**
 * Reads the pictures with the browser SDK of PaddleOCR in Chromium, one thread, no graphics card.
 * What it says is kept as it comes, with the place of each line, since the order is ours to make.
 *
 *   node scripts/spikes/ocr/run-paddle.mjs --variant=v6small [--pages=2] [filters of pages.mjs]
 */
const variants = {
  v5: { detector: 'PP-OCRv5_mobile_det_onnx' },
  v6small: { detector: 'PP-OCRv6_small_det_onnx' },
  /** Pictures of prepare.mjs, with even light. */
  v6smalleven: { detector: 'PP-OCRv6_small_det_onnx', from: 'pictures-even' },
  v6tiny: { detector: 'PP-OCRv6_tiny_det_onnx' },
  /** What the SDK does by itself: the page is made smaller for the detector, 960 dots at most. */
  v5small960: { detector: 'PP-OCRv5_mobile_det_onnx', options: { textDetLimitSideLen: 960 } },
  v6small960: { detector: 'PP-OCRv6_small_det_onnx', options: { textDetLimitSideLen: 960 } },
};
const recognisers = {
  ara: 'arabic_PP-OCRv5_mobile_rec_onnx',
  eng: 'PP-OCRv6_small_rec_onnx',
  spa: 'PP-OCRv6_small_rec_onnx',
};
const asked = (name, otherwise) =>
  (process.argv.find((one) => one.startsWith(`--${name}=`)) ?? `=${otherwise}`).split('=')[1];
const name = asked('variant', 'v6small');
/** A page as it is, up to 4,000 dots. */
const full = { textDetLimitSideLen: 4000, textDetLimitType: 'max' };
const { detector, options = full, from } = variants[name];
const folder = path.join(results, `paddle-${name}`);
mkdirSync(folder, { recursive: true });

const isRightToLeft = ({ page }) => page.lang === 'ara';
function inOrder(picture, { items }) {
  const pieces = items.map(({ poly, text, score }) => {
    const [xs, ys] = [0, 1].map((at) => poly.map((point) => point[at]));
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    return { box, confidence: Math.round(score * 100), text: readingOrder(text) };
  });
  return { text: inRows(pieces, isRightToLeft(picture) ? 'rtl' : 'ltr'), pieces };
}

const queue = chosen()
  .filter(({ id }) => !existsSync(path.join(folder, `${id}.json`)))
  .sort((a, b) => a.page.lang.localeCompare(b.page.lang));
console.log(`paddle-${name}: ${queue.length} pictures to read`);
const { address, missing, close } = await serve();
const browser = await chromium.launch({ channel: 'chromium' });
await Promise.all(
  Array.from({ length: Math.min(Number(asked('pages', 2)), queue.length) }, async () => {
    const { page, refused } = await openPage(browser, address);
    let recogniser;
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
      const wanted = recognisers[next.page.lang];
      if (wanted !== recogniser) {
        await page.evaluate((one) => engines.start('paddle', one), {
          detector,
          recogniser: wanted,
          options,
        });
        recogniser = wanted;
      }
      const picture = from
        ? `/${from}/${next.id}.png`
        : `/pictures/${next.id}.${next.state === 'clean' ? 'png' : 'jpg'}`;
      const read = await page.evaluate((one) => engines.read(one), picture);
      writeFileSync(path.join(folder, `${next.id}.raw.json`), JSON.stringify(read));
      writeFileSync(path.join(folder, `${next.id}.json`), JSON.stringify(inOrder(next, read)));
    }
    // The virus scanner of this computer puts a script of its own into pages. It is refused too.
    if (refused.length > 0)
      console.log('refused:', new Set(refused.map((one) => new URL(one).host)));
  }),
);
await browser.close();
close();
// The rules for the order may have changed since a picture was read.
for (const one of chosen()) {
  const raw = path.join(folder, `${one.id}.raw.json`);
  if (existsSync(raw))
    writeFileSync(
      path.join(folder, `${one.id}.json`),
      JSON.stringify(inOrder(one, JSON.parse(readFileSync(raw, 'utf8')))),
    );
}
if (missing.length > 0) console.log('missing:', [...new Set(missing)]);
