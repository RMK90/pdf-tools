import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import {
  createSays,
  createTranslator,
  isolate,
  labelsFor,
  locales,
  toolContent,
  type Locale,
} from '@pdf-tools/i18n';
import { readPagesOf } from '@pdf-tools/pdf-core';
import { PdfBuilder } from '../fixtures/builder.ts';
import { wordPages, wordPdf } from '../fixtures/word.ts';
import {
  chooseFiles,
  download,
  fixtureFile,
  openTool,
  pdfFile,
  resultLink,
  toolPages,
} from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { press } from './pages-ui.ts';
import { pages, siteLocales, toolLocales } from './site.ts';
import { filesFor } from './tool-files.ts';

/** A PDF as a Word file, see docs/tools/pdf-to-word.md. */
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const ID = 'pdf-to-word';
/** This site may not read scans yet. See "scan-to-word.spec.ts". */
const readsScans = pages.some(({ id }) => id === 'pdf-to-word/scan');

const pdfOf = (name: string, bytes: Uint8Array) => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from(bytes),
});

function controls(frame: Frame, locale: Locale) {
  const all = toolContent[ID]?.labels[locale];
  if (all === undefined) throw new Error('The tool has no texts');
  const labels = labelsFor(all, ['result']);
  const choice = labels.options['result'];
  if (choice === undefined) throw new Error('It says nothing about its choice');
  return {
    t: createTranslator(locale),
    says: createSays(locale, labels.says),
    choice,
    pick: (name: 'layout' | 'text') => frame.locator(`input[value=${name}]`),
    start: frame.locator('[data-action=start]'),
    side: frame.locator('.word'),
    looked: frame.locator('[data-looked=true]'),
    row: (name: string) => frame.locator(`[data-found=${name}]`),
    done: frame.getByRole('heading', { name: labels.done }),
    /** The number of the page in view. */
    stage: frame.locator('.stage-pages [aria-live]'),
  };
}

const open = async (page: Page, locale: Locale = 'en') => {
  const path = toolPages.find((one) => one.id === ID && one.locale === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale) };
};
const textIn = (bytes: Uint8Array) =>
  [...readPagesOf(bytes).values()].flat().map(({ text }) => text);

for (const locale of toolLocales) {
  const isArabic = locale === 'ar';
  const words = isArabic ? 'أعمال المكتبة' : 'What the library did';
  const report = pdfOf('report.pdf', wordPdf({ isArabic }));

  test(`${locale}: makes a Word file, without any network activity @cross`, async ({ page }) => {
    let frame = page.mainFrame();
    let ui = controls(frame, locale);
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
        await chooseFiles(frame, [report]);
        // Nothing is fetched after the file, not for the work either.
        await expect(ui.looked).toBeVisible(WORK);
      },
      async operate() {
        await press(ui.start);
        await expect(ui.done).toBeFocused(WORK);
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
    await expect(resultLink(frame)).toHaveAttribute('download', 'report.docx');
    const text = textIn(await download(page, frame));
    expect(text[0]).toBe(words);
    expect(text.join('\n')).toContain('Garden room\tParents');
  });

  for (const size of [WIDE, PHONE]) {
    test(`first visit, ${locale}, ${String(size.width)}: a file, one button, and nothing in the way`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await chooseFiles(frame, [report]);
      await expect(ui.looked).toBeVisible(WORK);
      // Before the button: the one choice, with what each means, and what is left out, by page.
      const { label, choices, hints } = ui.choice;
      const group = frame.getByRole('group', { name: label });
      await expect(group).toBeInViewport();
      for (const name of ['layout', 'text'])
        await expect(group).toContainText(choices?.[name] ?? '-');
      await expect(ui.pick('layout')).toBeChecked();
      await expect(group.getByText(hints?.['layout'] ?? '-')).toBeInViewport();
      await expect(ui.start).toBeInViewport();
      await expect(ui.start).toBeEnabled();
      const on = (at: number) => ui.says('pages', { count: 1, pages: isolate(String(at + 1)) });
      for (const [name, at] of [
        ['scans', wordPages.scan],
        ['forms', wordPages.form],
        ['unreadable', wordPages.unreadable],
      ] as const) {
        await expect(ui.row(name).getByText(ui.says(name))).toBeVisible();
        await expect(ui.row(name)).toContainText(on(at));
      }
      // A click shows the page.
      await press(ui.row('forms').locator('> button'));
      await expect(ui.stage).toHaveText(ui.t('stage.page', { page: wordPages.form + 1, total: 6 }));
      const check = async () => {
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
        const sideways = await frame.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(sideways).toBe(0);
      };
      await check();

      await press(ui.start);
      await expect(ui.done).toBeFocused(WORK);
      // The result names the table that became text, and what was missing before is named again.
      await expect(ui.side).toContainText(ui.says('compared'));
      await expect(ui.side).toContainText(ui.says('same'));
      await expect(ui.side).toContainText(ui.says('layout'));
      await expect(ui.row('tables')).toContainText(on(wordPages.table));
      await expect(ui.row('scans')).toBeVisible();
      // Its header is in the Word file.
      await expect(ui.row('headers')).toHaveCount(0);
      await expect(ui.row('differs')).toHaveCount(0);
      await expect(resultLink(frame)).toBeInViewport();
      await press(ui.row('tables').locator('> button'));
      await expect(ui.stage).toHaveText(
        ui.t('stage.page', { page: wordPages.table + 1, total: 6 }),
      );
      await check();
    });
  }

  test(`${locale}: the text alone leaves out headers, and names their pages`, async ({ page }) => {
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, [report]);
    await expect(ui.looked).toBeVisible(WORK);
    await ui.pick('text').press('Space');
    await press(ui.start);
    await expect(ui.done).toBeFocused(WORK);
    await expect(ui.side).toContainText(ui.says('text'));
    await expect(ui.side).toContainText(ui.says('sameBut'));
    await expect(ui.row('headers')).toContainText(
      ui.says('pages', { count: 2, pages: isolate('1-2') }),
    );
    const pagesRead = [...readPagesOf(await download(page, frame)).values()].flat();
    expect(pagesRead.map(({ text }) => text)[0]).toBe(words);
  });

  test(`${locale}: a file of scans alone gives no Word file, and says why`, async ({ page }) => {
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, [fixtureFile('scanned')]);
    await expect(ui.side.getByRole('status')).toHaveText(ui.says('onlyScans'), WORK);
    await expect(ui.start).toBeDisabled();
    await expect(frame.locator('[data-action=read-scan]')).toHaveCount(readsScans ? 1 : 0);
    await expect(frame.locator('[data-choice=scan]')).toHaveCount(0);
  });
}

test('nothing is said of what a file does not have', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [pdfFile('plain.pdf', 3)]);
  await expect(ui.side.getByRole('status')).toHaveText(ui.says('nothing'), WORK);
  await expect(frame.locator('[data-found]')).toHaveCount(0);
  await expect(ui.start).toBeEnabled();
});

test('a file without a word gives no Word file', async ({ page }) => {
  const { frame, ui } = await open(page);
  const empty = new PdfBuilder();
  empty.addPage();
  await chooseFiles(frame, [pdfOf('empty.pdf', empty.build())]);
  await expect(ui.side.getByRole('status')).toHaveText(ui.says('empty'), WORK);
  await expect(ui.start).toBeDisabled();
});

test('a file with a password asks for it, and becomes a Word file @cross', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [fixtureFile('encrypted-aes-256', 'secret.pdf')]);
  await frame.locator('input[type=password]').fill('secret');
  await page.keyboard.press('Enter');
  await expect(ui.looked).toBeVisible(WORK);
  await press(ui.start);
  await expect(ui.done).toBeFocused(WORK);
  expect(textIn(await download(page, frame))).toEqual(['Secret page 1', 'Secret page 2']);
});

test('works with the keyboard alone @cross', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, filesFor(ID));
  await expect(ui.looked).toBeVisible(WORK);
  const row = ui.row('scans').locator('> button');
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(row).toHaveAttribute('aria-current', 'true');
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(ui.done).toBeFocused(WORK);
});

test('long work can be stopped, and begun again', async ({ page }) => {
  // Some browsers start their worker anew slowly.
  test.slow();
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [pdfFile('long.pdf', 800)]);
  await expect(ui.start).toBeEnabled(WORK);
  await press(ui.start);
  await press(frame.getByRole('button', { name: ui.t('progress.cancel') }));
  await expect(frame.getByText(ui.t('progress.cancelled'))).toBeVisible();
  // What was not looked at yet is looked at now.
  await expect(ui.looked).toBeVisible(WORK);
  await press(ui.start);
  await expect(ui.done).toBeFocused({ timeout: 60_000 });
});

test('the file goes on to the tool that keeps the answers of a form', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, filesFor(ID));
  await expect(ui.looked).toBeVisible(WORK);
  await press(frame.locator('[data-before=flatten]'));
  await expect(frame.locator('[data-file=ready]')).toHaveCount(1, WORK);
  await expect(page.locator('h1')).toHaveText(toolContent['flatten']?.page.en.h1 ?? '');
});

test('every language leads to it from two tools and its home page', async ({ page }) => {
  for (const locale of siteLocales) {
    const own = pages.find((one) => one.id === ID && one.locale === locale);
    if (own === undefined) throw new Error(`No page in ${locale}`);
    for (const id of ['home', 'pdf-to-text', 'extract-pages']) {
      const from = pages.find((one) => one.id === id && one.locale === locale && !one.variant);
      if (from === undefined) throw new Error(`No page ${id} in ${locale}`);
      await page.goto(from.path);
      const links = page.locator('main').locator(`a[href*="${encodeURI(own.path)}"]`);
      expect(await links.count(), `${locale} ${id}`).toBeGreaterThan(0);
    }
  }
});
