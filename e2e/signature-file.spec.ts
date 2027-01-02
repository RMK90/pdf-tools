import { readFileSync } from 'node:fs';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import {
  chooseFiles,
  openTab,
  openTool,
  pdfFile,
  resultLink,
  saveFile,
  toolPages,
} from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press, pull, tick } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** A drawn signature is saved as a file and added again, see docs/tools/signing.md. */
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const FILE = pdfFile('report.pdf', 2);
const ids = ['sign', 'edit-pdf'];
const cases = toolPages.flatMap(({ id, locale, path }) =>
  ids.includes(id) && toolLocales.some((one) => one === locale) ? [{ id, locale, path }] : [],
);

function controls(frame: Frame, locale: Locale) {
  const t = createTranslator(locale);
  const way = (name: string) => frame.getByRole('radio', { name, exact: true });
  return {
    ...{ frame, t },
    pad: frame.locator('.sign-pad'),
    add: frame.locator('[data-action=add-drawing]'),
    // The bar beside a placed one has such a button too.
    save: frame
      .locator('.sign-panel')
      .getByRole('button', { name: t('sign.saveFile'), exact: true }),
    note: frame.getByText(t('sign.saveNote'), { exact: true }),
    blue: frame.locator('.sign-panel label:has(input[value=blue])'),
    typed: way(t('sign.type')),
    image: way(t('sign.image')),
    picture: frame.getByLabel(t('sign.choosePicture'), { exact: true }),
    placed: frame.locator('[data-placed]'),
  };
}

async function open(page: Page, path: string, locale: Locale) {
  const frame = await openTool(page, path);
  await chooseFiles(frame, [FILE]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  await openTab(frame, 'sign');
  const ui = controls(frame, locale);
  // The sheet of a phone slides in.
  await ui.pad.evaluate((pad) =>
    Promise.all(
      (pad.closest('.part-sheet')?.getAnimations() ?? []).map(({ finished }) => finished),
    ),
  );
  return ui;
}
type Ui = ReturnType<typeof controls>;

/** From a fifth to four fifths of the pad, so that its size is known. */
async function draw(page: Page, ui: Ui) {
  await ui.pad.hover();
  const box = await ui.pad.boundingBox();
  if (box === null) throw new Error('There is no pad');
  const at = (across: number, down: number) => ({
    x: box.x + box.width * across,
    y: box.y + box.height * down,
  });
  await pull(page, at(0.2, 0.7), at(0.5, 0.2));
  await pull(page, at(0.5, 0.2), at(0.8, 0.8));
}
/** In the units of the pad, with the pen. */
const drawnSize = async ({ pad }: Ui) => {
  const [, , width = 0, height = 0] =
    (await pad.getAttribute('viewBox'))?.split(' ').map(Number) ?? [];
  return [0.6 * width + 5, 0.6 * height + 5] as const;
};

async function save(page: Page, ui: Ui) {
  const event = page.waitForEvent('download');
  await press(ui.save);
  const done = await event;
  return { name: done.suggestedFilename(), bytes: readFileSync(await done.path()) };
}

/** Everything a browser can keep for a site, in the tool and in the page around it. */
const kept = async (page: Page) =>
  Promise.all(
    page.frames().map((frame) =>
      frame.evaluate(async () => ({
        local: Object.entries(localStorage),
        session: Object.entries(sessionStorage),
        databases: (await indexedDB.databases()).map(({ name }) => name),
        caches: await Promise.all(
          (await caches.keys()).map(async (name) => {
            const requests = await (await caches.open(name)).keys();
            return [name, requests.map(({ url }) => url).sort()];
          }),
        ),
        cookies: document.cookie,
      })),
    ),
  );

/** What a page gained, by its colours: ink, and paper that hides what was there. */
function gained(before: mupdf.PDFDocument, after: mupdf.PDFDocument, page: number) {
  const [one, other] = [before, after].map((pdf) => {
    const pixmap = pdf
      .loadPage(page)
      .toPixmap(mupdf.Matrix.scale(4, 4), mupdf.ColorSpace.DeviceRGB, false, true);
    // A copy: the memory of the engine moves when it grows.
    return { pixels: pixmap.getPixels().slice(), parts: pixmap.getNumberOfComponents() };
  });
  if (one === undefined || other === undefined) throw new Error('No page');
  const colours = new Map<string, number>();
  let [changed, whitened] = [0, 0];
  for (let at = 0; at < one.pixels.length; at += one.parts) {
    const [old, now] = [one, other].map(({ pixels }) => [...pixels.slice(at, at + 3)]);
    if (old === undefined || now === undefined || old.join() === now.join()) continue;
    changed++;
    // Red is nearly absent from blue ink, so only paper makes it brighter.
    if ((now[0] ?? 0) > (old[0] ?? 0) + 40) whitened++;
    colours.set(now.join(), (colours.get(now.join()) ?? 0) + 1);
  }
  const [most = ''] = [...colours].sort(([, a], [, b]) => b - a)[0] ?? [];
  return { changed, whitened, most: most.split(',').map(Number) };
}

for (const { id, locale, path } of cases.filter((one) => one.locale === 'en')) {
  test(`${id}: every stroke of a signature is drawn to its end @cross`, async ({ page }) => {
    await page.setViewportSize(WIDE);
    const ui = await open(page, path, locale);
    await draw(page, ui);
    // WebKit began to drag the drawing at the second stroke, as if it were a picture.
    const ink = await ui.pad
      .locator('path')
      .evaluate((path) => (path as unknown as SVGPathElement).getBBox().width);
    expect(Math.abs(ink - 0.6 * 600)).toBeLessThan(6);
  });
}

for (const { id, locale, path } of cases) {
  for (const size of [WIDE, PHONE]) {
    test(`${id}, ${locale}, ${String(size.width)}: a drawn signature is saved as a file, and only a drawn one`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const ui = await open(page, path, locale);
      await expect(ui.save).toBeDisabled();
      const before = await ui.pad.boundingBox();
      const drawn = await drawnSize(ui);
      await draw(page, ui);
      // Nothing moves under the finger.
      expect(await ui.pad.boundingBox()).toEqual(before);
      await expect(ui.save).toBeEnabled();
      if (id === 'edit-pdf') {
        // All of it fits into the panel, or into the sheet of a phone.
        for (const part of [ui.pad, ui.add, ui.save]) {
          await expect(part).toBeInViewport({ ratio: 1 });
        }
      }
      await expect(ui.note).toBeHidden();
      const { name, bytes } = await save(page, ui);
      await expect(ui.note).toBeVisible();
      expect(name).toBe(`${ui.t('sign.fileName')}.png`);
      expect(bytes.subarray(1, 4).toString()).toBe('PNG');
      // 8 bits, and colours with their opacity.
      expect([bytes[24], bytes[25]]).toEqual([8, 6]);
      // As the pad holds it, or as many pixels as the screen showed of it. Cut to the ink.
      const ratio = await ui.frame.evaluate(() => devicePixelRatio);
      const scale = Math.max(1, ((before?.width ?? 0) * ratio) / 600);
      const [width, height] = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
      expect(Math.abs(width - drawn[0] * scale)).toBeLessThan(6 * scale);
      expect(Math.abs(height - drawn[1] * scale)).toBeLessThan(6 * scale);
      // It is still there to be added.
      await press(ui.add);
      await expect(ui.placed).toHaveCount(1);
      // It gets the focus a moment later, and then the options of a phone go away. Before that they look open.
      await expect(ui.placed).toBeFocused();

      await openTab(ui.frame, 'sign');
      await tick(ui.typed);
      await expect(ui.save).toHaveCount(0);
      await tick(ui.image);
      await expect(ui.save).toHaveCount(0);
    });
  }

  test(`${id}, ${locale}: what was saved is added again as it was drawn, and nothing is kept @cross`, async ({
    page,
  }) => {
    let ui = controls(page.mainFrame(), locale);
    let picture = Buffer.alloc(0);
    let before: Awaited<ReturnType<typeof kept>> = [];
    await expectNoNetwork(page, {
      async load() {
        ui = await open(page, path, locale);
        before = await kept(page);
      },
      async operate() {
        await press(ui.blue);
        await draw(page, ui);
        picture = (await save(page, ui)).bytes;
        expect(await kept(page)).toEqual(before);
      },
    });
    // Everything goes, as on another day.
    await page.context().setOffline(false);
    ui = await open(page, path, locale);
    await expect(ui.save).toBeDisabled();
    await tick(ui.image);
    await ui.picture.setInputFiles([
      { name: 'signature.png', mimeType: 'image/png', buffer: picture },
    ]);
    await expect(ui.placed).toHaveCount(1);
    // On the printed picture in the lower half of the page, so that a background would be seen.
    await ui.placed.focus();
    for (let step = 0; step < 8; step++) await page.keyboard.press('Shift+ArrowDown');
    await saveFile(ui.frame);
    const after = openPdf((await download(page, resultLink(ui.frame))).bytes);
    const { changed, whitened, most } = gained(openPdf(FILE.buffer), after, 0);
    expect(changed).toBeGreaterThan(3000);
    // The ink is its own blue, and around it the page shows as before.
    [13, 38, 153].forEach((part, side) => {
      expect(Math.abs(part - (most[side] ?? 0))).toBeLessThan(4);
    });
    expect(whitened).toBe(0);
    // Every pixel of the file is in the document, so it was not made smaller or written as a photo.
    const width = picture.readUInt32BE(16);
    const [drawn, ...others] = imagesOf(after, 0).filter(({ isSeeThrough }) => isSeeThrough);
    expect(others).toEqual([]);
    // An edge without any ink may go.
    expect(Math.abs((drawn?.width ?? 0) - width)).toBeLessThanOrEqual(2);
    expect(drawn?.filter).not.toContain('DCT');
    // The page around the tool remembers which tools were used last, as the privacy page says. Nothing else.
    const [shell, ...frames] = before;
    expect(await kept(page)).toEqual([
      { ...shell, local: [['recent', JSON.stringify([id])]] },
      ...frames,
    ]);
  });
}

/** The pictures inside what was put on a page. */
function imagesOf(pdf: mupdf.PDFDocument, page: number) {
  const found: { width: number; filter: string; isSeeThrough: boolean }[] = [];
  const look = (resources: mupdf.PDFObject) => {
    resources.get('XObject').forEach((one) => {
      if (one.get('Subtype').asName() === 'Form') look(one.get('Resources'));
      else {
        found.push({
          width: one.get('Width').asNumber(),
          filter: one
            .get('Filter')
            .toString()
            .replace(/[[\]/]/g, ''),
          isSeeThrough: !one.get('SMask').isNull(),
        });
      }
    });
  };
  look(pdf.findPage(page).get('Resources'));
  return found;
}
