import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import {
  createSays,
  createTranslator,
  isolate,
  locales,
  toolContent,
  type Locale,
} from '@pdf-tools/i18n';
import { readXlsx } from '@pdf-tools/pdf-core';
import { PdfBuilder } from '../fixtures/builder.ts';
import { excelPages, excelPdf } from '../fixtures/excel.ts';
import { chooseFiles, download, fixtureFile, openTool, pdfFile, resultLink } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { press } from './pages-ui.ts';
import { pages, siteLocales, toolLocales } from './site.ts';
import { filesFor } from './tool-files.ts';

/** The tables of a PDF as an Excel file, see docs/tools/pdf-to-excel.md. */
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const ID = 'pdf-to-excel';
const TOTAL = 7;
/** The tool that reads text from images may not be on this site yet. */
const hasReader = pages.some(({ id }) => id === 'ocr');

const pdfOf = (name: string, bytes: Uint8Array) => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from(bytes),
});

function controls(frame: Frame, locale: Locale) {
  const labels = toolContent[ID]?.labels[locale];
  if (labels === undefined) throw new Error('The tool has no texts');
  return {
    t: createTranslator(locale),
    says: createSays(locale, labels.says),
    start: frame.locator('[data-action=start]'),
    asRows: frame.locator('[data-action=rows]'),
    side: frame.locator('.word'),
    looked: frame.locator('[data-looked=true]'),
    row: (name: string) => frame.locator(`[data-found=${name}]`),
    done: frame.getByRole('heading', { name: labels.done }),
    /** The number of the page in view. */
    stage: frame.locator('.stage-pages [aria-live]'),
  };
}

const open = async (page: Page, locale: Locale = 'en') => {
  // "toolPages" has only the languages in which every tool is tested in full.
  const path = pages.find((one) => one.id === ID && one.locale === locale)?.path;
  if (path === undefined) throw new Error(`No page in ${locale}`);
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale) };
};
const sheetsIn = async (page: Page, frame: Frame) =>
  readXlsx(new Blob([new Uint8Array(await download(page, frame))]));

type Sheets = Awaited<ReturnType<typeof sheetsIn>>;
/** What the cells hold, numbers as numbers. */
const heldBy = (sheet: Sheets[number] | undefined) =>
  [...(sheet?.cells.values() ?? [])].map((cell) =>
    cell.kind === 'text' ? cell.text : cell.kind === 'number' ? Number(cell.value) : cell.kind,
  );

/** Every language has its own words beside the button, so each is measured once. */
for (const locale of siteLocales) {
  const report = pdfOf('report.pdf', excelPdf({ isArabic: locale === 'ar' }));
  for (const size of [WIDE, PHONE]) {
    test(`first visit, ${locale}, ${String(size.width)}: a file, one button, and nothing in the way`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await chooseFiles(frame, [report]);
      await expect(ui.looked).toBeVisible(WORK);
      // Before the button: where tables were found, and what is left out, by page.
      const on = (at: number) => ui.says('pages', { count: 1, pages: isolate(String(at + 1)) });
      await expect(ui.row('tables').getByText(ui.says('tables'))).toBeInViewport();
      await expect(ui.row('tables')).toContainText(String(excelPages.numbers + 1));
      await expect(frame.locator('input[value=tables]')).toBeChecked();
      await expect(ui.start).toBeInViewport();
      await expect(ui.start).toBeEnabled();
      for (const [name, at] of [
        ['unsure', excelPages.table],
        ['scans', excelPages.scan],
        ['forms', excelPages.form],
        ['unreadable', excelPages.unreadable],
      ] as const) {
        await expect(ui.row(name).getByText(ui.says(name))).toBeVisible();
        await expect(ui.row(name)).toContainText(on(at));
      }
      // A click shows the page.
      await press(ui.row('unsure').locator('> button'));
      await expect(ui.stage).toHaveText(
        ui.t('stage.page', { page: excelPages.table + 1, total: TOTAL }),
      );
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
      await expect(ui.side).toContainText(ui.says('sheets', { count: 3 }));
      await expect(ui.side).toContainText(ui.says('compared'));
      await expect(ui.side).toContainText(ui.says('same'));
      await expect(ui.row('differs')).toHaveCount(0);
      // What looked like a table is named again, with the way to have it.
      await expect(ui.row('unsure')).toContainText(on(excelPages.table));
      await expect(ui.side.getByText(ui.says('rowsToo'))).toBeVisible();
      await expect(resultLink(frame)).toBeInViewport();
      await check();
      await press(ui.asRows);
      await expect(ui.side).toContainText(ui.says('compared'), WORK);
      await expect(ui.asRows).toHaveCount(0);
      const sheets = await sheetsIn(page, frame);
      const lines = sheets.find(
        ({ name }) => name === ui.says('sheet', { page: String(excelPages.table + 1) }),
      );
      // The table without lines, a cell for each of its parts.
      expect(heldBy(lines)).toEqual(expect.arrayContaining(['Garden room', 'Parents']));
    });
  }
}

for (const locale of toolLocales) {
  const isArabic = locale === 'ar';
  const report = pdfOf('report.pdf', excelPdf({ isArabic }));

  test(`${locale}: makes an Excel file, without any network activity @cross`, async ({ page }) => {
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
    await expect(resultLink(frame)).toHaveAttribute('download', 'report.xlsx');
    const sheets = await sheetsIn(page, frame);
    // Named by page, in the language of the site.
    const named = ui.says('sheet', { page: String(excelPages.numbers + 1) });
    expect(sheets.map(({ name }) => name)).toEqual([
      ui.says('sheet', { page: '1' }),
      named,
      `${named} (2)`,
    ]);
    expect(sheets[1]?.isFromRight).toBe(isArabic);
    expect(heldBy(sheets[1])).toEqual(expect.arrayContaining([1234.5, 980, 45.75, 0.125, -0.03]));
    // No text becomes a formula, and no code loses its zeros.
    expect(heldBy(sheets[2])).toEqual(
      expect.arrayContaining(['0071', '=SUM(A1)', '+plus', '@home']),
    );
  });

  test(`${locale}: puts the tables on one sheet, with the page above each @cross`, async ({
    page,
  }) => {
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, [report]);
    await expect(ui.looked).toBeVisible(WORK);
    // Folded away, and gone where it says nothing: whole pages have a sheet each.
    const one = frame.locator('input[value=one]');
    await expect(one).toBeHidden();
    await press(frame.locator('summary', { hasText: ui.t('options.more') }));
    await one.check();
    await expect(frame.getByText(ui.says('willOne'))).toBeVisible();
    await press(ui.start);
    await expect(ui.done).toBeFocused(WORK);
    await expect(ui.side).toContainText(ui.says('sheets', { count: 1 }));
    await expect(ui.side).toContainText(ui.says('same'));
    const sheets = await sheetsIn(page, frame);
    expect(sheets.map(({ name }) => name)).toEqual([ui.says('allTables')]);
    expect(sheets[0]?.isFromRight).toBe(isArabic);
    const second = ui.says('sheet', { page: String(excelPages.numbers + 1) });
    expect(heldBy(sheets[0])).toEqual(expect.arrayContaining([second, 1234.5, '0071']));
  });

  test(`${locale}: a file without a table gives its pages as rows`, async ({ page }) => {
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, [pdfFile('plain.pdf', 3)]);
    await expect(ui.side.getByText(ui.says('noTables'))).toBeVisible(WORK);
    // No empty file: the button waits for the other choice.
    await expect(ui.start).toBeDisabled();
    await press(ui.asRows);
    await expect(ui.done).toBeFocused(WORK);
    await expect(ui.side).toContainText(ui.says('sheets', { count: 3 }));
    expect(await sheetsIn(page, frame)).toHaveLength(3);
  });

  test(`${locale}: a file of scans alone gives no Excel file, and says why`, async ({ page }) => {
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, [fixtureFile('scanned')]);
    await expect(ui.side.getByRole('status')).toHaveText(ui.says('onlyScans'), WORK);
    await expect(ui.start).toBeDisabled();
    await expect(ui.asRows).toHaveCount(0);
    await expect(frame.locator('[data-before=ocr]')).toHaveCount(hasReader ? 1 : 0);
  });
}

test('names the pages where the rest of the file decided what a number is', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [pdfOf('open.pdf', excelPdf({ isOpen: true }))]);
  await expect(ui.looked).toBeVisible(WORK);
  await press(ui.start);
  await expect(ui.done).toBeFocused(WORK);
  await expect(ui.row('by-file').getByText(ui.says('byFile'))).toBeVisible();
  await expect(ui.row('by-file')).toContainText(String(excelPages.numbers + 1));
  const sheets = await sheetsIn(page, frame);
  expect(heldBy(sheets[2])).toEqual(expect.arrayContaining(['Visitors', 1403, 2150, 3127]));
});

test('a start before the look is over says that there is no table, and offers the rows', async ({
  page,
}) => {
  test.slow();
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [pdfFile('long.pdf', 800)]);
  await expect(ui.start).toBeEnabled(WORK);
  await press(ui.start);
  await expect(frame.getByRole('heading', { name: ui.says('noTablesTitle') })).toBeFocused({
    timeout: 60_000,
  });
  await press(ui.asRows);
  await expect(ui.done).toBeFocused({ timeout: 60_000 });
});

test('a file without a word gives no Excel file', async ({ page }) => {
  const { frame, ui } = await open(page);
  const empty = new PdfBuilder();
  empty.addPage();
  await chooseFiles(frame, [pdfOf('empty.pdf', empty.build())]);
  await expect(ui.side.getByRole('status')).toHaveText(ui.says('empty'), WORK);
  await expect(ui.start).toBeDisabled();
});

test('a file with a password asks for it, and becomes an Excel file', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [fixtureFile('encrypted-aes-256', 'secret.pdf')]);
  await frame.locator('input[type=password]').fill('secret');
  await page.keyboard.press('Enter');
  await press(ui.asRows);
  await expect(ui.done).toBeFocused(WORK);
  const sheets = await sheetsIn(page, frame);
  expect(sheets.flatMap(heldBy)).toEqual(['Secret page 1', 'Secret page 2']);
});

test('works with the keyboard alone @cross', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, filesFor(ID));
  await expect(ui.looked).toBeVisible(WORK);
  const row = ui.row('scans').locator('> button');
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(row).toHaveAttribute('aria-current', 'true');
  await frame.locator('input[value=tables]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(frame.locator('input[value=rows]')).toBeChecked();
  await expect(ui.row('unsure')).toHaveCount(0);
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(ui.done).toBeFocused(WORK);
  await expect(ui.side).toContainText(ui.says('sheets', { count: 6 }));
});

test('long work can be stopped, and begun again', async ({ page }) => {
  test.slow();
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [pdfFile('long.pdf', 800)]);
  await frame.locator('input[value=rows]').check();
  await expect(ui.start).toBeEnabled(WORK);
  await press(ui.start);
  await press(frame.getByRole('button', { name: ui.t('progress.cancel') }));
  await expect(frame.getByText(ui.t('progress.cancelled'))).toBeVisible();
  // What was not looked at yet is looked at now.
  await expect(ui.looked).toBeVisible({ timeout: 60_000 });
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
    for (const id of ['home', 'pdf-to-text', 'pdf-to-word']) {
      const from = pages.find((one) => one.id === id && one.locale === locale && !one.variant);
      if (from === undefined) throw new Error(`No page ${id} in ${locale}`);
      await page.goto(from.path);
      const links = page.locator('main').locator(`a[href*="${encodeURI(own.path)}"]`);
      expect(await links.count(), `${locale} ${id}`).toBeGreaterThan(0);
    }
  }
});
