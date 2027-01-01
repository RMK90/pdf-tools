import { chromium, firefox } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { factsOf } from '../../../packages/pdf-core/src/inspect/index.ts';
import { OURS, SANDBOXES, site } from './site.mjs';

/**
 * The PDF viewer of the browser, as a way to print: in a frame inside of ours, in a window of its own,
 * and with a file that asks to be printed when it is opened. Writes a picture of each into the folder.
 * Usage: node scripts/spikes/printing/viewer.mjs <folder> [chrome,firefox]
 */
const [folder, only] = process.argv.slice(2);

/** A page with a word on it, and what the file does when it is opened. */
function made(action) {
  const document = new mupdf.PDFDocument();
  const font = document.addSimpleFont(new mupdf.Font('Helvetica'));
  const page = document.addPage(
    [0, 0, 400, 300],
    0,
    document.addObject({ Font: { F0: font } }),
    'BT /F0 40 Tf 40 140 Td (SHEET IN A PDF) Tj ET',
  );
  document.insertPage(-1, page);
  if (action) document.getTrailer().get('Root').put('OpenAction', action);
  return Buffer.from(document.saveToBuffer('').asUint8Array());
}
const name = (word) => mupdf.PDFDocument.prototype.newName.call(new mupdf.PDFDocument(), word);
const FILES = {
  plain: made(),
  named: made({ S: name('Named'), N: name('Print') }),
  script: made({ S: name('JavaScript'), JS: '(this.print\\(\\);)' }),
};

for (const [kind, bytes] of Object.entries(FILES)) {
  const document = mupdf.PDFDocument.openDocument(bytes, 'application/pdf');
  const found = factsOf(document).findings.map(({ thing }) => thing);
  console.log(`inspect, a file with the action "${kind}": ${found.join() || 'nothing found'}`);
}

const wait = (time) => new Promise((resolve) => setTimeout(resolve, time));
const BROWSERS = {
  chrome: () => chromium.launch({ channel: 'chrome' }),
  firefox: () => firefox.launch({ firefoxUserPrefs: { 'pdfjs.disabled': false } }),
};
for (const browserName of only?.split(',') ?? Object.keys(BROWSERS)) {
  const save = async (page, title) =>
    writeFileSync(path.join(folder, `${browserName}-${title}.png`), await page.screenshot());

  for (const token of ['ours', 'modals', 'none']) {
    const browser = await BROWSERS[browserName]();
    const made = await site(SANDBOXES[token], { nests: true, pdf: FILES.plain });
    const page = await browser.newPage();
    await page.goto(made.shell);
    await page.frames()[1].evaluate(async () => {
      const blob = await (await fetch('/file.pdf')).blob();
      const inner = document.createElement('iframe');
      inner.src = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      inner.width = '800';
      inner.height = '400';
      document.body.prepend(inner);
    });
    await wait(2500);
    await save(page, `inside-${token}`);
    console.log(`${browserName}: a PDF in a frame inside, ${token}: see inside-${token}.png`);
    await Promise.race([browser.close(), wait(3000)]);
    made.close();
  }

  for (const token of ['popups', 'escape']) {
    const browser = await BROWSERS[browserName]();
    const made = await site(SANDBOXES[token], { pdf: FILES.plain });
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(made.shell);
    const next = context.waitForEvent('page', { timeout: 5000 }).catch(() => undefined);
    await page.frames()[1].evaluate(async () => {
      const blob = await (await fetch('/file.pdf')).blob();
      const address = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      document.querySelector('button').addEventListener('click', () => open(address, '_blank'));
    });
    await page.frames()[1].click('button');
    const opened = await next;
    await wait(2500);
    if (opened) await save(opened, `window-${token}`).catch((error) => console.log(error.message));
    console.log(`${browserName}: a PDF in a window, ${token}: ${opened?.url() ?? 'no window'}`);
    await Promise.race([browser.close(), wait(3000)]);
    made.close();
  }

  for (const kind of ['plain', 'named', 'script']) {
    const browser = await BROWSERS[browserName]();
    const made = await site(OURS, { pdf: FILES[kind] });
    const page = await browser.newPage();
    await page
      .goto(`${made.tool}/file.pdf`)
      .catch((error) => console.log(error.message.split('\n')[0]));
    await wait(3000);
    let prints = 'see the picture';
    if (browserName === 'chrome') {
      const session = await browser.newBrowserCDPSession();
      const { targetInfos } = await session.send('Target.getTargets');
      prints = targetInfos.some(({ url }) => url.startsWith('chrome://print'))
        ? 'asks to print'
        : 'does not';
    }
    await Promise.race([save(page, `opened-${kind}`).catch(() => undefined), wait(4000)]);
    console.log(`${browserName}: opened by itself, "${kind}": ${prints}`);
    await Promise.race([browser.close(), wait(3000)]);
    made.close();
  }
}
process.exit(0);
