import * as playwright from '@playwright/test';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { files } from './paths.mjs';
import { OFFICE_FONTS, setUp, startWith } from './set-up.mjs';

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
 * --small         ZetaOffice with the data file that trim.mjs made
 * --patience=60 seconds to wait for the start, twice that for a file
 * --files=a,b     only these; --out=name of the folder of the results
 * --from=real     the public files that real.mjs fetched, all of them unless --files names some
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
    files: { type: 'string' },
    from: { type: 'string', default: 'made' },
    out: { type: 'string' },
    fonts: { type: 'string' },
    isolation: { type: 'string' },
    patience: { type: 'string', default: '60' },
    small: { type: 'boolean', default: false },
    verbose: { type: 'boolean', default: false },
  },
});
const { engine, place, from } = options;
const all =
  from === 'made'
    ? ALL
    : readdirSync(path.join(files, from)).filter((name) => name.endsWith('.docx'));
const names = options.files?.split(',') ?? all;
const { tool, shell, address } = await setUp(options);

const type = playwright[options.browser];
const browser = await type.launch({
  ...(type.name() === 'chromium' ? { channel: 'chromium' } : {}),
  // Else a stop from outside looks like a crash of the page.
  handleSIGTERM: false,
});
const context = await browser.newContext();
if (options.fonts === 'local') {
  for (const { origin } of [shell, tool])
    await context.grantPermissions(['local-fonts'], { origin });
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
  if (!/^(http:\/\/localhost|blob:|data:|http:\/\/\w+\.kis)/.test(request.url()))
    outside.push(request.url());
});
page.on('response', async (response) => {
  if (options.verbose && response.request().isNavigationRequest())
    log.push(
      `policy as received by ${response.url()}: ${await response.headerValue('content-security-policy')}`,
    );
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
/** A fresh page with the engine started. Also after a file that hangs, or all that follow fail too. */
async function open() {
  await page.goto(address);
  const frame = place === 'frame' ? page.frames()[1] : page.mainFrame();
  await frame.waitForFunction(() => globalThis.engine);
  await within(
    frame.evaluate(startWith, [options.fonts, OFFICE_FONTS]),
    Number(options.patience) * 1000,
    'start',
  );
  return frame;
}

let failed = false;
try {
  let frame = await open();
  const out = path.join(files, 'out', options.out ?? `${engine}-${options.browser}`);
  mkdirSync(out, { recursive: true });
  for (const name of names) {
    try {
      const base64 = await within(
        frame.evaluate(
          async ([folder, file, filter]) => {
            const bytes = new Uint8Array(await (await fetch(`/${folder}/${file}`)).arrayBuffer());
            const result = await engine.convert(file, bytes, filter);
            let text = '';
            for (let i = 0; i < result.length; i += 32768)
              text += String.fromCharCode(...result.subarray(i, i + 32768));
            return btoa(text);
          },
          [from, name, FILTERS[name.split('.').at(-1)]],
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
      if (name !== names.at(-1)) frame = await open();
    }
  }
} catch (error) {
  failed = true;
  console.log(`FAILED ${error.message.slice(0, 600)}`);
}
console.log(
  `requests that left the computer: ${outside.length} ${[...new Set(outside)].join(' ').slice(0, 400)}`,
);
if (failed || options.verbose) {
  console.log(`not found: ${tool.missing.join(' ')}`);
  console.log(`asked for: ${tool.requests.slice(0, 60).join(' ')}`);
  console.log(
    log
      .map((line) => line.slice(0, 300))
      .slice(-40)
      .join('\n'),
  );
}
await browser.close();
tool.close();
shell.close();
process.exitCode = failed ? 1 : 0;
