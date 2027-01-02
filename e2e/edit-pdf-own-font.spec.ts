import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { isolate } from '@pdf-tools/i18n';
import type * as mupdf from 'mupdf';
import { linePages, linesPdf } from '../fixtures/letters-invoices.ts';
import { inFonts, officeFonts } from '../fixtures/office.ts';
import {
  chooseFiles,
  expectWork,
  openTool,
  resultLink,
  saveButton,
  saveFile,
  toolPages,
  useTool,
} from './frame.ts';
import {
  editor,
  goTo,
  open,
  PHONE,
  saved,
  textOf,
  type,
  WIDE,
  WORK,
  type Editor,
} from './line-ui.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press, tool } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** A line whose font lacks a letter goes into a font of ours, and that is seen before (docs/tools/edit-pdf-line.md). */
const ID = 'edit-pdf';
const own = toolLocales.filter((locale) =>
  toolPages.some((one) => one.id === ID && one.locale === locale),
);
const [FROM, TO] = ['27 Mill Road', '27 Żółw Road'];
const LINE_FONT = /\/assets\/(sans|serif)-[^/]*\.ttf$/;

const previewOf = ({ frame }: Editor) => frame.locator('.line-preview');
const shownFor = ({ says }: Editor, letters: string) =>
  says('ownFontShown', { letters: isolate(letters) });
/** Waits until the line is shown in the other font, and says that it is one. */
async function told(ui: Editor, letters = 'Ż') {
  await expect(ui.note).toContainText(shownFor(ui, letters).split(isolate(letters))[1] ?? '');
  await expect(ui.note).toContainText(letters);
  await expect(previewOf(ui)).toBeVisible();
  await expect(ui.problem).toHaveText('');
}
/** The names of the fonts in which a line stands. */
function fontsOf(pdf: mupdf.PDFDocument, page: number, text: string): string[] {
  const { blocks } = JSON.parse(pdf.loadPage(page).toStructuredText('preserve-spans').asJSON()) as {
    blocks: { lines?: { text: string; font: { name: string } }[] }[];
  };
  const spans = blocks.flatMap(({ lines = [] }) => lines);
  const own = spans.filter((one) => text.includes(one.text.trim()));
  return [...new Set(own.map(({ font }) => font.name.replace(/^[A-Z]{6}\+/, '')))];
}
const isDrawn = (picture: Locator) =>
  picture.evaluate((image: HTMLImageElement) => image.decode().then(() => image.naturalWidth > 0));

for (const locale of own) {
  test(`${locale}: a line goes into a similar font and is saved, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = editor(frame, locale);
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
      },
      async operate() {
        await type(ui, FROM, TO);
        await told(ui);
        await press(ui.done);
        await expect(ui.field).toHaveCount(0);
        await expect(ui.line(TO)).toBeVisible();
        await expect(ui.pictures).toHaveCount(1);
        await expect(ui.note).toHaveCount(0);
        await saveFile(frame);
      },
    });
    const pdf = openPdf((await download(page, resultLink(frame))).bytes);
    expect(textOf(pdf, linePages.letter)).toContain(TO);
    expect(textOf(pdf, linePages.letter)).not.toContain(FROM);
  });
}

for (const locale of own.filter((one) => ['en', 'ar'].includes(one)))
  for (const size of [WIDE, PHONE]) {
    test(`${locale}, ${String(size.width)}: a first visit sees the other font before the line is kept`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await type(ui, FROM, TO);
      await told(ui);
      expect(await isDrawn(previewOf(ui))).toBe(true);
      await expect(previewOf(ui)).toBeInViewport({ ratio: 1 });
      await expect(ui.field).toBeInViewport({ ratio: 1 });
      await expect(ui.note).toBeInViewport({ ratio: 1 });
      // It lies at the line, and has its size.
      const [line, shown] = [await ui.field.boundingBox(), await previewOf(ui).boundingBox()];
      expect(Math.abs((shown?.x ?? 0) - (line?.x ?? 0))).toBeLessThan(line?.height ?? 0);
      expect(Math.abs((shown?.y ?? 0) - (line?.y ?? 0))).toBeLessThan(3 * (line?.height ?? 0));
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
      const pdf = await saved(page, frame);
      expect(textOf(pdf, linePages.letter)).toContain(TO);
    });
  }

test('the line goes back to the font of the file with its letters, and one step takes it back', async ({
  page,
}) => {
  const { ui } = await open(page);
  await type(ui, FROM, TO);
  await told(ui);
  await ui.field.fill('84 Mill Road');
  await expect(previewOf(ui)).toHaveCount(0);
  await expect(ui.note).toHaveCount(0);
  await ui.field.fill(TO);
  await told(ui);
  await ui.field.press('Enter');
  await expect(ui.field).toHaveCount(0);
  await expect(ui.line(TO)).toBeVisible();
  // It is shown again when somebody opens it again.
  await type(ui, TO, `${TO}s`);
  await told(ui);
  await ui.field.press('Escape');
  await expect(ui.line(TO)).toBeVisible();
  await press(ui.undo);
  await expect(ui.line(FROM)).toBeVisible();
  await expectWork(ui.frame, false);
});

test('a click on another line keeps one that was shown, and opens the other', async ({ page }) => {
  const { ui } = await open(page);
  await type(ui, FROM, TO);
  await told(ui);
  await type(ui, '12 March 2026', '16 March 2026');
  await expect(ui.line(TO)).toBeVisible();
});

test('a turned line is shown along its field', async ({ page }) => {
  const { frame, ui } = await open(page);
  await goTo(frame, ui, linePages.turned);
  await type(ui, 'The page is turned in the file', 'The żółty page is turned');
  await told(ui, 'ż');
  // The page is turned in the file, so this line goes up or down.
  for (const one of [ui.field, previewOf(ui)]) {
    const box = await one.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThan(3 * (box?.width ?? Infinity));
  }
});

/**
 * A letter in a font as wide as Georgia, for which only the fonts that come with the tool are near enough, or in
 * one as wide as Calibri, for which Noto Sans is near enough as well.
 */
const office = (font: keyof typeof officeFonts) => ({
  name: 'office.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from(inFonts(officeFonts[font], () => linesPdf())),
});
async function openOffice(
  page: Page,
  before: () => Promise<unknown>,
  font: keyof typeof officeFonts = 'gelasio',
) {
  const frame = await openTool(page, tool(ID, 'en'));
  await before();
  const ui = editor(frame, 'en');
  await chooseFiles(frame, [office(font)]);
  await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
  await useTool(frame, 'line');
  return ui;
}

test('the fonts come with the tool, before a file is chosen @cross', async ({ page }) => {
  const done: string[] = [];
  page.on('requestfinished', (request) => {
    if (LINE_FONT.test(request.url())) done.push(request.url());
  });
  const ui = await openOffice(page, () => expect.poll(() => done.length).toBe(8));
  await type(ui, FROM, TO);
  await told(ui);
  expect(done).toHaveLength(8);
});

test('without them the tool opens files, says why a line stays, and asks for nothing again', async ({
  page,
}) => {
  const asked: string[] = [];
  let letGo = () => {};
  const isChosen = new Promise<void>((resolve) => (letGo = resolve));
  await page.route(LINE_FONT, async (route) => {
    asked.push(route.request().url());
    await isChosen;
    await route.abort('connectionreset');
  });
  const ui = await openOffice(page, () => expect.poll(() => asked.length).toBe(8));
  letGo();
  await type(ui, FROM, TO);
  await expect(ui.problem).toContainText(ui.says('ownFontEarly'));
  await press(ui.keep);
  // Another line, which the engine looks at: longer than a second try would take.
  await type(ui, '12 March 2026', '16 March 2026');
  await page.waitForTimeout(1500);
  expect(asked).toHaveLength(8);
});

test('a line stays in the font that was shown when the engine starts anew and has more fonts @cross', async ({
  page,
}) => {
  const asked: string[] = [];
  const came: string[] = [];
  let letGo = () => {};
  const isKept = new Promise<void>((resolve) => (letGo = resolve));
  await page.route(LINE_FONT, async (route) => {
    asked.push(route.request().url());
    await isKept;
    await route.continue();
  });
  page.on('requestfinished', (request) => {
    if (LINE_FONT.test(request.url())) came.push(request.url());
  });
  const ui = await openOffice(page, () => expect.poll(() => asked.length).toBe(8), 'carlito');
  await type(ui, FROM, TO);
  await told(ui);
  await press(ui.done);
  await expect(ui.line(TO)).toBeVisible();
  letGo();
  await expect.poll(() => came.length).toBe(8);
  const isPhone = (await ui.frame.locator('[data-action=save-sheet]').count()) > 0;
  if (isPhone) await press(saveButton(ui.frame));
  // The save of a small file is over before a hand could stop it.
  await (isPhone ? ui.frame.locator('[data-action=start]') : saveButton(ui.frame)).evaluate(
    (start: HTMLButtonElement) =>
      new Promise<void>((resolve) => {
        const observer = new MutationObserver(() => {
          const cancel = document.querySelector<HTMLButtonElement>('[data-action=cancel]');
          if (cancel === null) return;
          observer.disconnect();
          cancel.click();
          resolve();
        });
        observer.observe(document.body, { childList: true, subtree: true });
        start.click();
      }),
  );
  await expect(ui.frame.locator('[data-saving]')).toHaveCount(0);
  await expect(resultLink(ui.frame)).toHaveCount(0);
  const pdf = await saved(page, ui.frame);
  expect(textOf(pdf, 0)).toContain(TO);
  expect(fontsOf(pdf, 0, TO)).toEqual(['NotoSans-Regular']);
});
