import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, firefox, type Page } from '@playwright/test';
import type { Box } from './form.ts';
import { answers, forms, typedDates } from './forms.ts';

/**
 * Fills the made forms in the PDF viewers of installed browsers, as a person would, with mouse and keys, and saves
 * them: node scripts/spikes/forms/browsers.ts chrome|msedge|firefox <folder> [<form>]
 * Needs the files of make.ts in <folder>/made. The profile is a new one in <folder>. Nothing is sent: the files
 * are opened from the disk. Firefox is the one that Playwright brings, with its own viewer turned on.
 */
const [channel = '', folder = '', only = ''] = process.argv.slice(2);
/** Where the page stands in a window of 1000 by 1300, and how large. Read from a picture of each viewer. */
const VIEWERS = {
  chrome: { left: 306, top: 59, scale: 689 / 595 },
  msedge: { left: 103, top: 48, scale: 794 / 595 },
} as const;
/** As fast as a person types. At full speed the scripts of Firefox lose letters, which nobody would see in life. */
const KEYS = { delay: 90 };
let viewer: { readonly left: number; readonly top: number; readonly scale: number } =
  VIEWERS[channel as keyof typeof VIEWERS];
const out = path.join(folder, channel);
mkdirSync(out, { recursive: true });

const profile = path.join(folder, `profile-${channel}`);
const usual = { headless: true, acceptDownloads: true, viewport: { width: 1000, height: 1300 } };
const context =
  channel === 'firefox'
    ? await firefox.launchPersistentContext(profile, {
        ...usual,
        viewport: { width: 1000, height: 1500 },
        firefoxUserPrefs: { 'pdfjs.disabled': false },
      })
    : await chromium.launchPersistentContext(profile, {
        ...usual,
        channel,
        args: ['--no-first-run', '--disable-sync'],
      });
console.log(channel, context.browser()?.version());
try {
  for (const [name, { pages }] of Object.entries(forms)) {
    if (only !== '' && only !== name) continue;
    const page = await context.newPage();
    // Edge saves into the file that is open, so it gets a copy.
    const copy = path.join(out, `${name}.pdf`);
    copyFileSync(path.join(folder, 'made', `${name}.pdf`), copy);
    await page.goto(pathToFileURL(copy).href);
    await page.waitForTimeout(2500);
    if (channel === 'firefox') {
      const shown = await page.locator('.page').first().boundingBox();
      if (shown === null) throw new Error('no page is shown');
      viewer = { left: shown.x, top: shown.y, scale: shown.width / 595 };
    }
    const fields = pages[0]?.fields ?? [];
    const boxOf = (id: string): Box => fields.find((field) => field.id === id)?.box ?? [0, 0, 0, 0];
    const click = async ([x, y, width, height]: Box) => {
      await page.mouse.click(
        viewer.left + (x + width / 2) * viewer.scale,
        viewer.top + (y + height / 2) * viewer.scale,
      );
      await page.waitForTimeout(150);
    };
    if (name.startsWith('kinds')) await fillKinds(page, name, boxOf, click);
    else if (name === 'sums') {
      for (const [at, [quantity, price]] of [['2', '10.50'], ['1', '99.99'], ['3', '0.1']].entries()) {
        await click(boxOf(`quantity${String(at + 1)}`));
        await page.keyboard.type(quantity ?? '', KEYS);
        await click(boxOf(`price${String(at + 1)}`));
        await page.keyboard.type(price ?? '', KEYS);
      }
      // Beside the fields: the Tab key does not leave the last one in Firefox, and then it is not counted yet.
      await click([60, 600, 20, 20]);
    } else if (name === 'dates') {
      for (const [id, text] of Object.entries(typedDates)) {
        await click(boxOf(id));
        await page.keyboard.type(text, KEYS);
      }
      await page.keyboard.press('Tab');
    } else {
      // The first place is found with the Tab key too, from a click beside the fields.
      await page.mouse.click(viewer.left + 300 * viewer.scale, viewer.top + 500 * viewer.scale);
      for (let at = 1; at <= 6; at++) {
        await page.keyboard.press('Tab');
        await page.waitForTimeout(100);
        await page.keyboard.type(String(at), KEYS);
      }
      await page.keyboard.press('Tab');
    }
    // Sums and formats come a moment after a field is left.
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(out, `${name}.png`) });
    const saved = await save(page, copy).catch((error: unknown) => String(error).slice(0, 300));
    // So that a file without answers is never taken for one.
    if (typeof saved === 'string') writeFileSync(copy, '');
    if (typeof saved === 'string') console.log(`${name}: not saved, ${saved}`);
    else {
      writeFileSync(path.join(out, `${name}.pdf`), saved);
      console.log(`${name}: saved, ${String(saved.length)} bytes`);
    }
    await page.close();
  }
} finally {
  await context.close();
}

async function fillKinds(
  page: Page,
  name: string,
  boxOf: (id: string) => Box,
  click: (box: Box) => Promise<void>,
) {
  const type = async (id: string, text: string) => {
    await click(boxOf(id));
    for (const [at, line] of text.split('\n').entries()) {
      if (at > 0) await page.keyboard.press('Enter');
      await page.keyboard.type(line, KEYS);
    }
  };
  await type('name', name.endsWith('ar') ? answers.arabic : answers.latin);
  await type('own', answers.arabic);
  await type('address', answers.lines);
  await type('postcode', answers.postcode);
  await type('birth', answers.birth);
  await type('amount', answers.amount);
  await type('pin', answers.pin);
  await click(boxOf('agree'));
  await click(forms[name]?.pages[0]?.fields.flatMap((field) => (field.kind === 'radio' ? field.boxes : []))[1] ?? [0, 0, 0, 0]);
  // The second of the list, with the keys: what a drop-down list looks like is different everywhere.
  await click(boxOf('country'));
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const [x, y, width] = boxOf('languages');
  await click([x, y + 20, width, 16]);
  await page.keyboard.press('Tab');
}

/** The file as the viewer itself writes it: with the button "With your changes" in Chrome, with "Save" in Edge. */
async function save(page: Page, file: string): Promise<Buffer> {
  if (channel === 'msedge') {
    const before = readFileSync(file).length;
    await page.mouse.click(905, 20);
    await page.waitForTimeout(2000);
    const after = readFileSync(file);
    if (after.length === before) throw new Error('the file did not change');
    return after;
  }
  if (channel === 'firefox') {
    const text = await page.evaluate(async () => {
      interface Viewer {
        pdfDocument: { saveDocument: () => Promise<Uint8Array> };
      }
      const { pdfDocument } = (window as unknown as { PDFViewerApplication: Viewer }).PDFViewerApplication;
      return Array.from(await pdfDocument.saveDocument(), (byte) => String.fromCharCode(byte)).join('');
    });
    return Buffer.from(text, 'latin1');
  }
  const frame = page.frames().find((one) => one.url().startsWith('chrome-extension://'));
  if (frame === undefined) throw new Error('no viewer');
  const text = await frame.evaluate(async () => {
    interface Viewer {
      currentController: { save: (kind: string) => Promise<{ dataToSave: ArrayBuffer }> };
    }
    const shown = document.querySelector('pdf-viewer') as unknown as Viewer;
    const { dataToSave } = await shown.currentController.save('EDITED');
    return Array.from(new Uint8Array(dataToSave), (byte) => String.fromCharCode(byte)).join('');
  });
  return Buffer.from(text, 'latin1');
}
