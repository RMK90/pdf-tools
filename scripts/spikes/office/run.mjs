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
 * --isolation=none  today's headers, without isolation; dip or classic
 * --policy=eval   our Content-Security-Policy with 'unsafe-eval', and the engines as they come
 * --policy=open   the same and 'unsafe-inline' for styles, which the editors of OnlyOffice need
 * --policy=ours   our policy as it is, and the engines as they come
 * --policy=patched our policy as it is, and the engines after "no-eval.mjs" (default)
 * --patience=60 seconds to wait for the start, twice that for a file
 * --files=a,b     only these; --out=name of the folder of the results; 
 * --fonts=local   the installed fonts of Office, by Local Font Access, given to the engine
 * --fonts=mapped  our choice of the nearest free Arabic fonts, see pages/nearest.conf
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
    isolation: { type: 'string' },
    patience: { type: 'string', default: '60' },
    verbose: { type: 'boolean', default: false },
  },
});
const { engine, place } = options;
const isolation = options.isolation ?? (place === 'frame' ? 'dip' : 'classic');
const policy = (text) => {
  if (!['eval', 'open'].includes(options.policy)) return text;
  const evaluating = text.replace("'wasm-unsafe-eval'", "'wasm-unsafe-eval' 'unsafe-eval'");
  return options.policy === 'eval' ? evaluating : evaluating.replace("style-src 'self'", "style-src 'self' 'unsafe-inline'");
};

// The editors of OnlyOffice load their parts from addresses relative to this folder.
const start = engine === 'x2t-editor' ? '/euro/web-apps/apps/documenteditor/main/spike.html' : '/';
let shell;
const tool = await serve({
  mounts: Object.fromEntries([
    ['/pages/', path.join(import.meta.dirname, 'pages')],
    ...['zeta', 'zetajs', 'matbee', 'made', 'x2t', 'euro', 'ream', 'fonts'].map((each) => [`/${each}/`, path.join(files, each)]),
  ]),
  pages: { [start]: `<!doctype html><body><script type="module" src="/pages/${engine}.js"></script>` },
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
    '/': `<!doctype html><iframe src="${tool.origin}${start}" sandbox="allow-scripts allow-same-origin allow-downloads" allow="local-fonts" width="900" height="600"></iframe>`,
  },
  headers: () => ISOLATION.none,
});

const type = playwright[options.browser];
const browser = await type.launch({
  ...(type.name() === 'chromium' ? { channel: 'chromium' } : {}),
  // Else a stop from outside looks like a crash of the page.
  handleSIGTERM: false,
});
const context = await browser.newContext();
if (options.fonts === 'local') {
  for (const { origin } of [shell, tool]) await context.grantPermissions(['local-fonts'], { origin });
}
const page = await context.newPage();
const log = [];
page.on('console', (message) => log.push(message.text()));
page.on('pageerror', (error) => log.push(`page error: ${error.message}`));
page.on('crash', () => log.push('THE PAGE CRASHED'));
// The virus scanner of this computer writes a script of its own into pages without https. It is not
// ours and is left out of the count.
const outside = [];
page.on('request', (request) => {
  if (!/^(http:\/\/localhost|blob:|data:|http:\/\/\w+\.kis)/.test(request.url())) outside.push(request.url());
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
/** Runs in the frame: collects the fonts to hand over, then starts the engine. */
async function startWith([choice, families]) {
  const bytes = async (address) => new Uint8Array(await (await fetch(address)).arrayBuffer());
  const fonts = [];
  if (choice === 'local') {
    const names = new Set();
    for (const face of await queryLocalFonts()) {
      if (!families.includes(face.family)) continue;
      const data = new Uint8Array(await (await face.blob()).arrayBuffer());
      fonts.push({ filename: `local-${face.postscriptName}.ttf`, data });
      names.add(face.family);
    }
    console.log(`${fonts.length} installed fonts handed over: ${[...names].join(', ')}`);
  }
  if (choice === 'mapped') fonts.push({ filename: 'fc_local.conf', data: await bytes('/pages/nearest.conf') });
  await engine.start(fonts);
}
const OFFICE_FONTS = ['Calibri', 'Cambria', 'Arial', 'Times New Roman', 'Traditional Arabic', 'Simplified Arabic', 'Sakkal Majalla'];

let failed = false;
try {
  await page.goto(place === 'frame' ? shell.origin : tool.origin + start);
  const frame = place === 'frame' ? page.frames()[1] : page.mainFrame();
  await frame.waitForFunction(() => globalThis.engine);
  await within(frame.evaluate(startWith, [options.fonts, OFFICE_FONTS]), Number(options.patience) * 1000, 'start');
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
        Number(options.patience) * 2000,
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
if (failed || options.verbose) {
  console.log(`not found: ${tool.missing.join(' ')}`);
  console.log(`asked for: ${tool.requests.slice(0, 60).join(' ')}`);
  console.log(log.map((line) => line.slice(0, 300)).slice(-40).join('\n'));
}
await browser.close();
tool.close();
shell.close();
process.exitCode = failed ? 1 : 0;
