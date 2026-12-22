import { get } from 'node:https';
import { readFileSync } from 'node:fs';
import { chromium, firefox, webkit, type BrowserContext } from '@playwright/test';
import { collect, generatePdf } from '../../fixtures/pdf.ts';
import { stagingTargets } from '../deploy/targets.ts';

/**
 * Measures the merge page on the staging sites, as a visitor meets it: with nothing cached, and
 * again with the browser's cache filled. Run "pnpm deploy:staging" first. Takes about a minute.
 */
const shell = stagingTargets.shell.origin;
const tool = stagingTargets.tool.origin;
const page = '/en/merge-pdf/';
const RUNS = 3;
const engines = { Chromium: chromium, Firefox: firefox, WebKit: webkit };

const manifest = JSON.parse(
  readFileSync('apps/tool-frame/dist-staging/asset-manifest.json', 'utf8'),
) as string[];
const wasm = manifest.find((file) => file.endsWith('.wasm')) ?? '';

/** The bytes that cross the network for a file, and how they are compressed. */
function transfer(url: string, encodings: string) {
  return new Promise<{ bytes: number; encoding: string }>((resolve, reject) => {
    get(url, { headers: { 'accept-encoding': encodings } }, (response) => {
      let bytes = 0;
      response.on('data', (chunk: Buffer) => (bytes += chunk.length));
      response.on('end', () => {
        resolve({ bytes, encoding: response.headers['content-encoding'] ?? 'none' });
      });
    }).on('error', reject);
  });
}

const file = {
  name: 'one.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from(collect(generatePdf({ kind: 'mixed', pages: 2, bytes: 60_000, label: 'a' }))),
};

interface Times {
  /** From asking for the page until the tool in it can take a file. */
  readonly interactive: number;
  /** From choosing a file until the engine has opened it and drawn its first page. */
  readonly engineReady: number;
}

async function measure(context: BrowserContext): Promise<Times> {
  const tab = await context.newPage();
  const started = Date.now();
  await tab.goto(shell + page);
  const input = tab.frameLocator('#tool-frame iframe').locator('input[type=file]');
  await input.waitFor({ state: 'attached' });
  const interactive = Date.now() - started;

  const frame = tab.frames().find((candidate) => candidate.url().startsWith(tool));
  if (frame === undefined) throw new Error('The tool frame did not load');
  // Taken inside the frame, so that the time this script needs to notice is not counted.
  const ready = frame.evaluate<number>(`new Promise((resolve) => {
    let chosen = 0;
    document.querySelector('input[type=file]').addEventListener('change', () => {
      chosen = performance.now();
    }, { capture: true });
    new MutationObserver(() => {
      if (chosen > 0 && document.querySelector('[data-file=ready]')) resolve(performance.now() - chosen);
    }).observe(document.body, { subtree: true, childList: true, attributes: true });
  })`);
  await input.setInputFiles(file);
  const engineReady = await ready;
  await tab.close();
  return { interactive, engineReady };
}

const median = (values: number[]) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

const sizes = await Promise.all(
  ['br', 'gzip', 'identity'].map(async (encoding) => ({
    asked: encoding,
    ...(await transfer(tool + wasm, encoding)),
  })),
);
console.log('Engine (WASM) as it crosses the network:');
for (const { asked, bytes, encoding } of sizes) {
  console.log(`  asked for ${asked}: ${(bytes / 1e6).toFixed(2)} MB, content-encoding ${encoding}`);
}

const rows: string[] = [];
for (const [name, type] of Object.entries(engines)) {
  const cold: Times[] = [];
  const warm: Times[] = [];
  for (let run = 0; run < RUNS; run++) {
    const browser = await type.launch();
    try {
      const context = await browser.newContext();
      cold.push(await measure(context));
      warm.push(await measure(context));
    } finally {
      await browser.close();
    }
  }
  for (const [cache, times] of [
    ['cold', cold],
    ['warm', warm],
  ] as const) {
    const cells = [
      median(times.map((time) => time.interactive)),
      median(times.map((time) => time.engineReady)),
    ].map((value) => value.toFixed(0));
    rows.push(`| ${name} | ${cache} | ${cells.join(' | ')} |`);
  }
}
console.log(
  [
    '',
    `Median of ${String(RUNS)} runs, a new browser for each cold run.`,
    '| Browser | Cache | Page to tool ready (ms) | File chosen to engine ready (ms) |',
    '| --- | --- | --- | --- |',
    ...rows,
  ].join('\n'),
);
