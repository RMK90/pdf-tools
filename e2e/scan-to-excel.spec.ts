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
import { excelPages, excelPdf } from '../fixtures/excel.ts';
import {
  mixedTables,
  speckledPdf,
  tablePdf,
  tables,
  tablesPdf,
  type ScannedTable,
} from '../fixtures/scans.ts';
import { download, openTool, resultLink } from './frame.ts';
import { expectNoNetwork, isInjectedLocally } from './no-network.ts';
import { press } from './pages-ui.ts';
import { loaded, READ, scanFile } from './scan-ui.ts';
import { pages } from './site.ts';

/** The tables of a scan as an Excel file, see docs/tools/scan-to-excel.md. */
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const TOOL = 'pdf-to-excel';
const SCAN = 'pdf-to-excel/scan';
const written = pages.filter(({ id }) => id === SCAN).map(({ locale }) => locale);

test.describe.configure({ timeout: 180_000 });
test.skip(written.length === 0, 'This site finds no tables in scans yet');

const tableIn = (locale: Locale): ScannedTable => {
  const found = tables.find(({ languages }) => languages[0] === locale);
  if (found === undefined) throw new Error(`There is no table in ${locale}`);
  return found;
};

function controls(frame: Frame, locale: Locale) {
  const content = toolContent[TOOL];
  const labels = content?.labels[locale];
  if (labels === undefined) throw new Error('The tool has no texts');
  return {
    t: createTranslator(locale),
    says: createSays(locale, labels.says),
    scans: createSays(locale, content?.variants['scan']?.[locale]?.scans),
    file: frame.locator('input[type=file]'),
    start: frame.locator('[data-action=start]'),
    asRows: frame.locator('[data-action=rows]'),
    side: frame.locator('.word'),
    looked: frame.locator('[data-looked=true]'),
    row: (name: string) => frame.locator(`[data-found=${name}]`),
    done: frame.getByRole('heading', { name: labels.done }),
    on: (count: number, which: string) =>
      createSays(locale, labels.says)('pages', { count, pages: isolate(which) }),
  };
}

const open = async (page: Page, locale: Locale = 'en', id = SCAN) => {
  const path = pages.find((one) => one.id === id && one.locale === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale) };
};
const sheetsIn = async (page: Page, frame: Frame) =>
  readXlsx(new Blob([new Uint8Array(await download(page, frame))]));
type Sheet = Awaited<ReturnType<typeof sheetsIn>>[number];
/** Numbers as numbers: a figure that stayed text is no use in Excel. */
const heldBy = (sheet: Sheet | undefined) =>
  [...(sheet?.cells.values() ?? [])].map((cell) =>
    cell.kind === 'text' ? cell.text : cell.kind === 'number' ? Number(cell.value) : cell.kind,
  );
const figuresOf = ({ rows }: ScannedTable) =>
  rows.slice(1).flatMap((row) => row.slice(1).map((text) => Number(text.replace(',', ''))));

const check = async (page: Page, frame: Frame) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
  const sideways = await frame.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sideways).toBe(0);
};

for (const locale of written) {
  const table = tableIn(locale);

  test(`${locale}: makes an Excel file of a scan, without any network activity @cross`, async ({
    page,
  }) => {
    const file = await scanFile([tablePdf(table)]);
    let frame = page.mainFrame();
    let ui = controls(frame, locale);
    await expectNoNetwork(page, {
      async load() {
        const engine = page.waitForResponse(/\/mupdf-wasm[^/]*\.wasm$/, READ);
        ({ frame, ui } = await open(page, locale));
        await loaded(frame);
        await (await engine).finished();
      },
      async operate() {
        await ui.file.setInputFiles([file]);
        await press(ui.start);
        await expect(ui.done).toBeFocused(READ);
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
    await expect(resultLink(frame)).toHaveAttribute('download', 'scan.xlsx');
    const [sheet, ...others] = await sheetsIn(page, frame);
    expect(others).toEqual([]);
    const held = heldBy(sheet);
    const misread = figuresOf(table).filter((figure) => !held.includes(figure));
    // With Arabic, 1118.40 is not read as a number. That is what the page warns of.
    expect(misread).toEqual(locale === 'ar' ? [1118.4] : []);
    expect(held).toHaveLength(table.rows.flat().length);
  });

  for (const size of [WIDE, PHONE])
    test(`first visit, ${locale}, ${String(size.width)}: a file, one button, and what to check`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await loaded(frame);
      // The page reads scans anyway, so there is nothing to tick.
      await expect(frame.locator('[data-choice=scan]')).toHaveCount(0);
      await check(page, frame);

      await ui.file.setInputFiles([await scanFile([tablePdf(table)])]);
      await expect(ui.looked).toBeVisible(READ);
      await expect(ui.row('scans')).toContainText(ui.scans('willRead'));
      // Nothing says that there is no table before the page was read.
      await expect(ui.side).not.toContainText(ui.says('noTables'));
      await expect(ui.start).toBeInViewport();
      await expect(ui.start).toBeEnabled();
      await check(page, frame);

      await press(ui.start);
      await expect(ui.done).toBeFocused(READ);
      await expect(resultLink(frame)).toBeInViewport();
      await expect(ui.side).toContainText(ui.says('sheets', { count: 1 }));
      await expect(ui.row('read')).toContainText(ui.scans('read'));
      await expect(ui.row('read')).toContainText(ui.on(1, '1'));
      await expect(ui.side).toContainText(ui.scans('compared'));
      await expect(ui.side).toContainText(ui.says('same'));
      // The page is clean, and its lines are not print that is missing.
      await expect(ui.row('unread')).toHaveCount(0);
      await expect(ui.row('scans')).toHaveCount(0);
      await expect(frame.locator('[data-digits]')).toHaveCount(locale === 'ar' ? 1 : 0);
      await check(page, frame);
    });
}

test('only the scans of a mixed file are read, and each table gets its sheet', async ({ page }) => {
  const { frame, ui } = await open(page);
  await loaded(frame);
  const text = new Blob([excelPdf({ isArabic: false })]);
  const parts = [text, tablePdf(tableIn('en')), speckledPdf()];
  await ui.file.setInputFiles([await scanFile(parts, 'mixed.pdf')]);
  await expect(ui.looked).toBeVisible(READ);
  await press(ui.start);
  await expect(ui.done).toBeFocused(READ);
  // The seven pages of the first file, and this one.
  await expect(ui.row('read')).toContainText(ui.on(2, `${String(excelPages.scan + 1)}, 8`));
  // The last page is full of specks, and named once.
  await expect(ui.row('givenUp')).toContainText(ui.on(1, '9'));
  await expect(ui.row('unread')).toHaveCount(0);
  const sheets = await sheetsIn(page, frame);
  expect(heldBy(sheets.at(-1))).toEqual(expect.arrayContaining(figuresOf(tableIn('en'))));
});

test('a page without a table offers whole pages, and is not read again', async ({ page }) => {
  const { frame, ui } = await open(page);
  await loaded(frame);
  const words = { name: 'words', languages: ['en'], text: ['The library is open to everyone.'] };
  await ui.file.setInputFiles([await scanFile([words])]);
  await press(ui.start);
  const answer = frame.locator('[data-answer=excel]');
  await expect(answer).toContainText(ui.says('noTables'), READ);
  await expect(resultLink(frame)).toHaveCount(0);
  await press(ui.asRows);
  await expect(ui.done).toBeFocused(READ);
  const [sheet] = await sheetsIn(page, frame);
  expect(heldBy(sheet).join(' ')).toContain('library');
});

test('images without a word give no Excel file', async ({ page }) => {
  const { frame, ui } = await open(page);
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([{ name: 'empty', languages: ['en'], text: [] }])]);
  await press(ui.start);
  await expect(frame.locator('[data-answer=excel]')).toContainText(ui.scans('noWords'), READ);
  await expect(resultLink(frame)).toHaveCount(0);
});

const german: ScannedTable = {
  name: 'table-german',
  languages: ['de'],
  title: 'Einnahmen und Ausgaben der Bibliothek im ersten Quartal',
  rows: [
    ['Monat', 'Einnahmen', 'Ausgaben'],
    ['Januar', '204.50', '316.20'],
    ['Februar', '987.10', '285.75'],
    ['März', '450.00', '402.30'],
    ['Gebühren', '118.40', '96.15'],
    ['Zuschüsse', '720.00', '655.80'],
    ['Summe', '641.60', '1004.25'],
  ],
};

for (const size of [WIDE, PHONE])
  test(`a scan in another language: said beside the result, and a way to the choice, ${String(size.width)} @cross`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const { frame, ui } = await open(page);
    await loaded(frame);
    const asked: string[] = [];
    page.on('request', (request) => asked.push(request.url()));
    await ui.file.setInputFiles([await scanFile([tablePdf(german)])]);
    await press(ui.start);
    // The table is there all the same, and nothing is loaded by itself.
    await expect(ui.done).toBeFocused(READ);
    await expect(resultLink(frame)).toBeInViewport();
    const hint = frame.locator('[data-better=de]');
    await expect(hint).toContainText(ui.scans('betterLanguage', { language: isolate('German') }));
    expect(asked.filter((url) => url.startsWith('http') && !isInjectedLocally(url))).toEqual([]);
    await check(page, frame);

    const second = frame.locator('[data-select=second-language]');
    await expect(second).toHaveCount(0);
    await hint.locator('[data-action=language]').focus();
    await page.keyboard.press('Enter');
    await expect(second).toBeFocused();
    await second.selectOption('de');
    await loaded(frame);
    await ui.file.setInputFiles([await scanFile([tablePdf(german)])]);
    await press(ui.start);
    await expect(ui.done).toBeFocused(READ);
    await expect(hint).toHaveCount(0);
    const [sheet] = await sheetsIn(page, frame);
    // English alone reads "Gebuhren".
    expect(heldBy(sheet)).toContain('Gebühren');
  });

for (const size of [WIDE, PHONE])
  test(`quarters, dates and a table in another language on one page, ${String(size.width)}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const { frame, ui } = await open(page);
    await loaded(frame);
    await ui.file.setInputFiles([await scanFile([tablesPdf(mixedTables)])]);
    await press(ui.start);
    await expect(ui.done).toBeFocused(READ);
    await expect(frame.locator('[data-better=de]')).toContainText(
      ui.scans('partLanguage', { language: isolate('German') }),
    );
    await check(page, frame);
    const [quarters, dates, german] = await sheetsIn(page, frame);
    expect(heldBy(quarters)).toEqual(expect.arrayContaining(['Q1', 'Q2', 'Q3', 'Q4']));
    // 12, 30 and 15 January.
    expect(heldBy(dates)).toEqual(expect.arrayContaining([46034, 46052, 46037]));
    expect(heldBy(german)).toContain('Einnahmen');
  });

test('an Arabic page says it too, from right to left', async ({ page }) => {
  const { frame, ui } = await open(page, 'ar');
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([tablePdf(tableIn('en'))])]);
  await press(ui.start);
  const hint = frame.locator('[data-better]');
  await expect(hint).toBeVisible(READ);
  await expect(hint).toHaveCSS('direction', 'rtl');
  await check(page, frame);
});

test('works with the keyboard alone @cross', async ({ page }) => {
  const { frame, ui } = await open(page);
  await loaded(frame);
  await ui.file.setInputFiles([await scanFile([tablePdf(tableIn('en'))])]);
  await expect(ui.start).toBeEnabled(READ);
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(ui.done).toBeFocused(READ);
});

test('the page of the tool reads no scans itself, and leads to the page that does', async ({
  page,
}) => {
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url()));
  const { frame, ui } = await open(page, 'en', TOOL);
  await expect(frame.locator('[data-choice=scan]')).toHaveCount(0);
  await ui.file.setInputFiles([await scanFile([tablePdf(tableIn('en'))])]);
  await expect(ui.looked).toBeVisible(READ);
  await expect(ui.start).toBeDisabled();
  expect(asked.filter((url) => /\.traineddata|tesseract-core/.test(url))).toEqual([]);
});

test('two pages of its language lead to it, and it leads back', async ({ page }) => {
  for (const locale of written) {
    const pathOf = (id: string) =>
      pages.find((one) => one.id === id && one.locale === locale)?.path;
    const leads = async (from: string, to: string) => {
      await page.goto(pathOf(from) ?? '');
      const links = page.locator('main').locator(`a[href*="${encodeURI(pathOf(to) ?? '?')}"]`);
      expect(await links.count(), `${locale}: ${from} to ${to}`).toBeGreaterThan(0);
    };
    await leads(TOOL, SCAN);
    await leads('pdf-to-word/scan', SCAN);
    await leads(SCAN, TOOL);
  }
});
