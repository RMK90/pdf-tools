import * as playwright from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { files } from './paths.mjs';
import { ISOLATION, serve, toolHeaders } from './server.mjs';

/**
 * Turns the made files into PDFs with one engine, in one browser, in a frame like ours.
 *
 *   node scripts/spikes/office/run.mjs --engine=zeta --browser=chromium
 *
 * --place=frame   the sandboxed frame inside a shell, isolated by its own header (default)
 * --place=page    the tool origin as a page of its own, with the two classic headers
 * --policy=eval   our Content-Security-Policy with 'unsafe-eval', and the engines as they come
 * --policy=ours   our policy as it is, and the engines as they come
 * --policy=patched our policy as it is, and the engines after "no-eval.mjs" (default)
 * --files=a,b     only these; --out=name of the folder of the results; --fonts=system, see fonts.mjs
 */
const FILTERS = { docx: 'writer_pdf_Export', xlsx: 'calc_pdf_Export', pptx: 'impress_pdf_Export' };
const ALL = ['two-pages.docx', 'arabic.docx', 'sheet.xlsx', 'slides.pptx', 'hundred-pages.docx'];
const { values: options } = parseArgs({
  options: {
    engine: { type: 'string' },
    browser: { type: 'string', default: 'chromium' },
    place: { type: 'string', default: 'frame' },
    policy: { type: 'string', default: 'patched' },
    files: { type: 'string', default: ALL.join() },
    out: { type: 'string' },
    fonts: { type: 'string' },
    verbose: { type: 'boolean', default: false },
  },
});
const { engine, place } = options;
const isolation = place === 'frame' ? 'dip' : 'classic';
const policy = (text) =>
  options.policy === 'eval' ? text.replace("'wasm-unsafe-eval'", "'wasm-unsafe-eval' 'unsafe-eval'") : text;

let shell;
const tool = await serve({
  mounts: Object.fromEntries([
    ['/pages/', path.join(import.meta.dirname, 'pages')],
    ...['zeta', 'zetajs', 'matbee', 'made', 'x2t', 'euro', 'reamkit', 'node_modules'].map((each) => [`/${each}/`, path.join(files, each)]),
  ]),
  pages: { '/': `<!doctype html><body><script type="module" src="/pages/${engine}.js"></script>` },
  instead:
    options.policy === 'patched'
      ? {
          '/zeta/soffice.js': path.join(files, 'zeta-no-eval', 'soffice.js'),
          '/matbee/wasm/soffice.js': path.join(files, 'matbee-no-eval', 'soffice.js'),
        }
      : {},
  headers: () => toolHeaders(shell?.origin ?? "'none'", isolation, policy),
});
shell = await serve({
  mounts: {},
  pages: {
    '/': `<!doctype html><iframe src="${tool.origin}/" sandbox="allow-scripts allow-same-origin allow-downloads" allow="local-fonts" width="900" height="600"></iframe>`,
  },
  headers: () => ISOLATION.none,
});

const type = playwright[options.browser];
const browser = await type.launch(type.name() === 'chromium' ? { channel: 'chromium' } : {});
const page = await browser.newPage();
const log = [];
page.on('console', (message) => log.push(message.text()));
page.on('pageerror', (error) => log.push(`page error: ${error.message}`));
page.on('crash', () => log.push('THE PAGE CRASHED'));
// The virus scanner of this computer writes a script of its own into pages without https. It is not
// ours and is left out of the count.
const outside = [];
page.on('request', (request) => {
  if (!/^(http:\/\/localhost|blob:|data:|http:\/\/gc\.kis)/.test(request.url())) outside.push(request.url());
});
page.on('response', async (response) => {
  if (options.verbose && response.request().isNavigationRequest())
    log.push(`policy as received by ${response.url()}: ${await response.headerValue('content-security-policy')}`);
});

const within = (promise, ms, what) => {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${what}: nothing in ${ms / 1000} s`)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
};
let failed = false;
try {
  await page.goto(place === 'frame' ? shell.origin : tool.origin);
  const frame = place === 'frame' ? page.frames()[1] : page.mainFrame();
  await frame.waitForFunction(() => globalThis.engine);
  await within(frame.evaluate(() => engine.start().then(() => undefined)), 120e3, 'start');
  const out = path.join(files, 'out', options.out ?? `${engine}-${options.browser}`);
  mkdirSync(out, { recursive: true });
  for (const name of options.files.split(',')) {
    try {
      const base64 = await within(
        frame.evaluate(
          async ([file, filter]) => {
            const bytes = new Uint8Array(await (await fetch(`/made/${file}`)).arrayBuffer());
            const result = await engine.convert(file, bytes, filter);
            let text = '';
            for (let i = 0; i < result.length; i += 32768) text += String.fromCharCode(...result.subarray(i, i + 32768));
            return btoa(text);
          },
          [name, FILTERS[name.split('.').at(-1)]],
        ),
        180e3,
        name,
      );
      const bytes = Buffer.from(base64, 'base64');
      writeFileSync(path.join(out, `${name}.pdf`), bytes);
      console.log(`${name}: ${bytes.length} bytes of PDF`);
    } catch (error) {
      failed = true;
      console.log(`${name}: FAILED ${error.message.slice(0, 600)}`);
    }
  }
} catch (error) {
  failed = true;
  console.log(`FAILED ${error.message.slice(0, 600)}`);
}
console.log(`requests that left the computer: ${outside.length} ${[...new Set(outside)].join(" ").slice(0, 400)}`);
if (failed || options.verbose) console.log(log.slice(-40).join('\n').slice(0, 6000));
await browser.close();
tool.close();
shell.close();
process.exitCode = failed ? 1 : 0;
