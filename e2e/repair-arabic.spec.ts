import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createSays, createTranslator, locales, toolContent, type Locale } from '@pdf-tools/i18n';
import { brokenArabicPdf, brokenKind, opened } from '../fixtures/broken-arabic.ts';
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
import { openPdf, press } from './pages-ui.ts';
import { pages, siteLocales, toolLocales } from './site.ts';
import { filesFor } from './tool-files.ts';

/** Arabic text whose letters come out of a file as others, see docs/tools/repair-arabic.md. */
const WORK = { timeout: 30_000 };
const WIDE = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const ID = 'repair-arabic';

const pdfOf = (name: string, bytes: Uint8Array) => ({
  name: `${name}.pdf`,
  mimeType: 'application/pdf',
  buffer: Buffer.from(bytes),
});
const broken = (kind: string, count = 1) =>
  pdfOf('letter', brokenArabicPdf(brokenKind(kind), count));

/** The same file with a signature, which a changed file cannot keep. */
function signed() {
  const pdf = opened(brokenArabicPdf(brokenKind('wrong-letter')));
  const field = pdf.addObject({ FT: 'Sig', T: 'sign', V: { ByteRange: [0, 10, 20, 10] } });
  field.put('FT', pdf.newName('Sig'));
  field.get('V').put('Type', pdf.newName('Sig'));
  pdf
    .getTrailer()
    .get('Root')
    .put('AcroForm', { SigFlags: 3, Fields: [field] });
  return pdfOf('signed', new Uint8Array(pdf.saveToBuffer('').asUint8Array()));
}

function controls(frame: Frame, locale: Locale) {
  const labels = toolContent[ID]?.labels[locale];
  if (labels === undefined) throw new Error('The tool has no texts');
  return {
    t: createTranslator(locale),
    says: createSays(locale, labels.says),
    start: frame.locator('[data-action=start]'),
    count: frame.locator('[data-letters]'),
    examples: frame.locator('.letters-examples li'),
    report: frame.locator('.letters'),
    done: frame.getByRole('heading', { name: labels.done }),
  };
}

const open = async (page: Page, locale: Locale = 'en') => {
  const path = toolPages.find((one) => one.id === ID && one.locale === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale) };
};
const textOf = (bytes: Uint8Array) =>
  openPdf(bytes).loadPage(0).toStructuredText('').asText().normalize('NFC');

for (const locale of toolLocales) {
  test(`${locale}: reports by itself and saves a copy, without any network activity @cross`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = controls(frame, locale);
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
        await chooseFiles(frame, filesFor(ID));
      },
      async operate() {
        await expect(ui.count).toHaveAttribute('data-letters', /^[1-9]/, WORK);
        await press(ui.start);
        await expect(ui.done).toBeFocused(WORK);
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
    await expect(frame.locator('[data-repaired]')).toBeVisible();
    await expect(frame.getByText(ui.says('same'))).toBeVisible();
    await expect(resultLink(frame)).toHaveAttribute('download', 'letter-arabic.pdf');
    const bytes = await download(page, frame);
    // The first letter of the word came out as another.
    expect(textOf(filesFor(ID)[0]?.buffer ?? new Uint8Array())).toContain('كالختبار');
    expect(textOf(bytes)).toMatch(/لالختبار|للاختبار/);
  });

  for (const size of [WIDE, PHONE]) {
    test(`first visit, ${locale}, ${String(size.width)}: a file, one button, and nothing in the way`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const { frame, ui } = await open(page, locale);
      await chooseFiles(frame, filesFor(ID));
      await expect(ui.count).toHaveAttribute('data-letters', /^[1-9]/, WORK);
      const count = Number(await ui.count.getAttribute('data-letters'));
      await expect(ui.count).toHaveText(ui.says('count', { count }));
      await expect(ui.count).toBeInViewport();
      await expect(ui.start).toBeInViewport();
      await expect(ui.start).toBeEnabled();
      await expect(ui.report).toContainText(ui.says('fonts', { count: 1 }));
      // A few words before and after, in letters now.
      const example = ui.examples.first();
      await expect(example).toBeInViewport();
      await expect(example.locator('[data-before]')).toHaveText(/^ك/);
      await expect(example.locator('[data-after]')).toHaveText(/^ل/);
      await expect(ui.report).toContainText(ui.says('judge'));
      // A click shows the page of it.
      await press(example.getByRole('button'));
      await expect(frame.locator('.stage')).toBeInViewport();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
      await press(ui.start);
      await expect(ui.done).toBeFocused(WORK);
    });
  }

  for (const [name, file, sentences] of [
    [
      'with text that is right as far as its fonts tell',
      pdfFile('right.pdf', 1),
      ['right', 'places'],
    ],
    ['with pages that are only pictures', fixtureFile('scanned'), ['pictures']],
  ] as const) {
    test(`${locale}: ${name} there is no copy, and it says why`, async ({ page }) => {
      const { frame, ui } = await open(page, locale);
      await chooseFiles(frame, [file]);
      await expect(ui.count).toHaveText(ui.says('nothing'), WORK);
      for (const sentence of sentences) await expect(ui.report).toContainText(ui.says(sentence));
      await expect(frame.locator('[data-unreadable]')).toHaveCount(0);
      await expect(ui.start).toBeDisabled();
    });
  }

  test(`${locale}: letters that nothing names are counted, and not called right`, async ({
    page,
  }) => {
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, [broken('no-table-nothing')]);
    await expect(ui.count).toHaveText(ui.says('nothing'), WORK);
    await expect(frame.locator('[data-unreadable]')).toHaveText(/\d/);
    await expect(ui.report).not.toContainText(ui.says('right'));
    await expect(ui.start).toBeDisabled();
  });
}

test('works with the keyboard alone @cross', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [broken('no-table', 2)]);
  await expect(ui.start).toBeEnabled(WORK);
  const example = ui.examples.first().locator('> button');
  await example.focus();
  await page.keyboard.press('Enter');
  await expect(example).toHaveAttribute('aria-current', 'true');
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(ui.done).toBeFocused(WORK);
});

test('a signed file: the copy says that it is not signed any more', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [signed()]);
  await expect(frame.getByText(ui.t('inspect.signed'))).toBeVisible(WORK);
  await press(ui.start);
  await expect(ui.done).toBeFocused(WORK);
  await expect(frame.getByText(ui.t('redact.signed'))).toBeVisible();
});

test('the result goes on to the tool that takes the text out', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, filesFor(ID));
  await expect(ui.start).toBeEnabled(WORK);
  await press(ui.start);
  await expect(ui.done).toBeFocused(WORK);
  await press(frame.locator('[data-next=pdf-to-text]'));
  await expect(frame.locator('[data-file=ready]')).toHaveCount(1, WORK);
});

/** Written in two languages. The others say nothing of it, not even in a link. */
test('its two languages lead to it, and the others nowhere', async ({ page }) => {
  const own = pages.filter(({ id }) => id === ID);
  expect(own.map(({ locale }) => locale).sort()).toEqual(['ar', 'en']);
  for (const locale of siteLocales) {
    const isThere = own.some((one) => one.locale === locale);
    for (const id of ['', 'pdf-to-text', 'repair']) {
      const path = pages.find((one) => one.id === id && one.locale === locale && !one.variant);
      if (path === undefined) continue;
      await page.goto(path.path);
      const links = own.map((one) => `a[href*="${encodeURI(one.path)}"]`).join();
      // In the page itself where it is there, and nowhere at all where it is not.
      const where = isThere ? page.locator('main').locator(links) : page.locator(links);
      if (isThere) expect(await where.count(), `${locale} ${id}`).toBeGreaterThan(0);
      else expect(await where.count(), `${locale} ${id}`).toBe(0);
    }
  }
});
