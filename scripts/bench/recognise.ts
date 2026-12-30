import { execFileSync, spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices, firefox, webkit, type Browser, type Page } from '@playwright/test';
import type {} from '../../apps/tool-frame/src/recognise/lab-api.ts';
import { scanPdf, scans } from '../../fixtures/scans.ts';
import { rendererPeak } from './memory.ts';
import { slowWorker } from './slow-worker.ts';

/**
 * Measures text recognition in real browsers, as the tool frame does it: pages drawn by the PDF engine and
 * read by as many workers as the computer carries. The phone is an emulation, as in "mobile.ts": one
 * worker, whose engine is four times slower. There is no budget yet, so nothing fails (SPECS 5.3).
 *
 *   node scripts/bench/recognise.ts
 *
 * Takes about a minute. Run it alone: it uses all processors.
 */
const PORT = '4519';
const PHONE_SLOWDOWN = 4;
/** Pages of the longer runs. Memory must not grow from the first to the second. */
const PAGES = [24, 72] as const;

const repo = fileURLToPath(new URL('../..', import.meta.url));
const app = path.join(repo, 'apps/tool-frame');
execFileSync(
  process.execPath,
  [path.join(app, 'node_modules/vite/bin/vite.js'), 'build', '--mode', 'golden'],
  { cwd: app, stdio: ['ignore', 'ignore', 'inherit'] },
);
const server = spawn(
  process.execPath,
  [path.join(repo, 'scripts/static-server/serve.ts'), path.join(app, 'dist-golden'), PORT],
  { stdio: 'inherit' },
);

/** A page full of our own Arabic text. */
async function fullPage(from: string) {
  const [, ...paragraphs] = scans.find(({ name }) => name === from)?.text ?? [];
  const text = Array.from({ length: 14 }, (_, at) => paragraphs[at % paragraphs.length] ?? '');
  const pdf = await scanPdf({ name: 'full', languages: ['ar'], text }).arrayBuffer();
  return { buffer: Buffer.from(pdf), words: text.join(' ').split(' ').length };
}
const plain = await fullPage('arabic');
/** With every vowel mark the engine is unsure, so more of the page is read twice. */
const vowelled = await fullPage('arabic-vowelled');

interface Row {
  readonly 'load (ms)': number;
  readonly pages: number;
  readonly 'first page (s)': string;
  readonly 'all (s)': string;
  readonly 's a page': string;
  readonly 'longest stall (ms)': number;
  readonly 'peak memory (MB)'?: number;
}
const rows: Record<string, Row> = {};

async function open(page: Page): Promise<number> {
  await page.goto(`http://localhost:${PORT}/recognise.html`);
  await page.waitForFunction(() => 'recogniseLab' in globalThis);
  const took = await page.evaluate(async () => {
    const start = performance.now();
    await globalThis.recogniseLab.load(['ar']);
    return performance.now() - start;
  });
  await choose(page, plain.buffer);
  return Math.round(took);
}

const choose = (page: Page, buffer: Buffer) =>
  page.setInputFiles('input', { name: 'full.pdf', mimeType: 'application/pdf', buffer });

async function measure(name: string, page: Page, load: number, pages: number, browser?: Browser) {
  const { first, all, stall } = await page.evaluate(async (times) => {
    const start = performance.now();
    let [last, longest, firstDone] = [start, 0, 0];
    const timer = setInterval(() => {
      const now = performance.now();
      longest = Math.max(longest, now - last - 10);
      last = now;
      if (firstDone === 0 && globalThis.recogniseLab.progress.length > 0) firstDone = now - start;
    }, 10);
    await globalThis.recogniseLab.read({ times });
    clearInterval(timer);
    const took = performance.now() - start;
    return { first: firstDone || took, all: took, stall: longest };
  }, pages);
  const peak = browser && (await rendererPeak(browser));
  const seconds = (ms: number) => (ms / 1000).toFixed(1);
  rows[name] = {
    'load (ms)': load,
    pages,
    'first page (s)': seconds(first),
    'all (s)': seconds(all),
    's a page': (all / pages / 1000).toFixed(2),
    'longest stall (ms)': Math.round(stall),
    ...(peak === undefined ? {} : { 'peak memory (MB)': Math.round(peak / 1e6) }),
  };
  console.error(`${name}: done`);
}

let cancelled = 0;
try {
  // One after the other, so that runs do not slow each other down.
  for (const [name, type] of Object.entries({
    Chromium: chromium,
    Firefox: firefox,
    WebKit: webkit,
  })) {
    const browser = await type.launch();
    try {
      const page = await browser.newPage();
      const load = await open(page);
      const isChromium = type === chromium;
      for (const pages of isChromium ? PAGES : [PAGES[0]])
        await measure(
          `${name}, ${String(pages)} pages`,
          page,
          load,
          pages,
          isChromium ? browser : undefined,
        );
      if (!isChromium) continue;
      cancelled = await page.evaluate(async () => {
        const reading = globalThis.recogniseLab.read({ times: 40 }).catch(() => undefined);
        while (globalThis.recogniseLab.progress.length === 0)
          await new Promise((resolve) => setTimeout(resolve, 10));
        const start = performance.now();
        globalThis.recogniseLab.cancel();
        await reading;
        return performance.now() - start;
      });
      await page.evaluate(() => globalThis.recogniseLab.load(['ar']));
      await choose(page, vowelled.buffer);
      await measure(`${name}, vowel marks`, page, load, PAGES[0], browser);
    } finally {
      await browser.close();
    }
  }

  const browser = await chromium.launch();
  try {
    const context = await browser.newContext(devices['Pixel 7']);
    const page = await context.newPage();
    await page.route(/\/assets\/worker-[^/]*\.js$/, async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: slowWorker(PHONE_SLOWDOWN) + (await response.text()) });
    });
    const load = await open(page);
    await measure('Phone, emulated', page, load, 3, browser);
    await choose(page, vowelled.buffer);
    await measure('The same, vowel marks', page, load, 3, browser);
  } finally {
    await browser.close();
  }
} finally {
  server.kill();
}
console.log(
  `A page of ${String(plain.words)} Arabic words, or ${String(vowelled.words)} with vowel marks, a scan of 200 dpi.`,
);
console.table(rows);
console.log(`Cancelling took ${cancelled.toFixed(0)} ms, with the workers freed.`);
