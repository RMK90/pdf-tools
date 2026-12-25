import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, isolate, locales, toolContent, type Locale } from '@pdf-tools/i18n';
import { arabicLines, generateArabicPdf } from '../fixtures/arabic.ts';
import { collect, generatePdf } from '../fixtures/pdf.ts';
import { AWKWARD_PASSWORD } from '../fixtures/index.ts';
import { chooseFiles, fixtureFile, openTool, resultLink, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, press } from './pages-ui.ts';

/** Text out of a PDF, see docs/tools/pdf-to-text.md. */
const both = Object.keys(locales) as Locale[];
const WORK = { timeout: 30_000 };

const file = (name: string, bytes: Uint8Array) => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from(bytes),
});
const arabic = () => file('تقرير.pdf', collect(generateArabicPdf(arabicLines, 'presentation')));

/**
 * All lines but the one with vowel marks and the one above it: the engine finds a mark that such a file
 * draws in front of its line in the wrong place (docs/tools/pdf-to-text.md).
 */
const plainLines = arabicLines.map(({ source }) => source).filter((_, at) => at !== 1 && at !== 2);

function controls(frame: Frame, locale: Locale) {
  const t = createTranslator(locale);
  const labels = toolContent['pdf-to-text']?.labels[locale];
  if (labels === undefined) throw new Error('The tool has no texts');
  return {
    t,
    labels,
    start: frame.locator('[data-action=start]'),
    result: frame.locator('.job'),
    text: frame.locator('.text-preview'),
    copy: frame.getByRole('button', { name: t('text.copy'), exact: true }),
  };
}

async function open(page: Page, locale: Locale = 'en') {
  const path = toolPages.find((item) => item.id === 'pdf-to-text' && item.locale === locale)?.path;
  const frame = await openTool(page, path);
  return { frame, ui: controls(frame, locale) };
}

/** What the page puts on the clipboard, without touching the one of the computer that runs the test. */
async function copied(frame: Frame, press: () => Promise<void>): Promise<string> {
  await frame.evaluate(() => {
    globalThis.addEventListener('copy', (event) => {
      document.documentElement.dataset['copied'] = event.clipboardData?.getData('text/plain') ?? '';
    });
  });
  await press();
  return (await frame.locator('html').getAttribute('data-copied')) ?? '';
}

for (const locale of both) {
  test(`${locale}: Arabic comes out in reading order, to copy and to download, without any network activity`, async ({
    page,
  }) => {
    let frame = page.mainFrame();
    let ui = controls(frame, locale);
    await expectNoNetwork(page, {
      async load() {
        ({ frame, ui } = await open(page, locale));
        await chooseFiles(frame, [arabic()]);
      },
      async operate() {
        await press(ui.start);
        await expect(resultLink(frame)).toBeVisible(WORK);
        await expect(ui.text).toContainText(arabicLines[0]?.source ?? '');
        const { name, bytes } = await download(page, resultLink(frame));
        expect(name).toBe('تقرير.txt');
        const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        const lines = text.trimEnd().normalize('NFC').split('\n');
        for (const line of plainLines) expect(lines).toContain(line);
        expect(await copied(frame, () => press(ui.copy))).toBe(text.trimEnd());
        await expect(ui.result).toContainText(ui.t('text.copied'));
      },
    });
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
  });

  test(`${locale}: a scan has no text, and the result says so instead of giving an empty file`, async ({
    page,
  }) => {
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, [fixtureFile('scanned')]);
    await press(ui.start);
    await expect(
      frame.getByRole('heading', { name: ui.t('text.title.none'), exact: true }),
    ).toBeFocused(WORK);
    await expect(ui.result).toContainText(ui.t('text.none'));
    await expect(frame.locator('a[download]')).toHaveCount(0);
  });

  test(`${locale}: no accessibility problems, and fits the narrowest phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const { frame, ui } = await open(page, locale);
    await chooseFiles(frame, [arabic()]);
    await press(ui.start);
    await expect(ui.text).toBeVisible(WORK);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    const sideways = await frame.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sideways).toBe(0);
  });
}

test('pages without text are named, and the others still come', async ({ page }) => {
  const { frame, ui } = await open(page);
  // The second page of "geometry" has text as well, so an empty one is made by hand.
  const bytes = collect(generatePdf({ kind: 'text', pages: 2, bytes: 20_000, label: 'Two' }));
  const mupdf = await import('mupdf');
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  pdf.insertPage(1, pdf.addPage([0, 0, 300, 300], 0, {}, ''));
  await chooseFiles(frame, [file('two.pdf', pdf.saveToBuffer('').asUint8Array().slice())]);
  await press(ui.start);
  await expect(ui.text).toContainText('Two page 1', WORK);
  await expect(ui.result).toContainText(ui.t('text.without', { count: 1, pages: isolate('2') }));
  const { bytes: text } = await download(page, resultLink(frame));
  expect(text.toString('utf8')).toContain('Two page 2');
});

test('a locked file is read with its password', async ({ page }) => {
  const { frame, ui } = await open(page);
  await chooseFiles(frame, [fixtureFile('encrypted-awkward-password')]);
  await frame.locator('input[type=password]').fill(AWKWARD_PASSWORD);
  await frame.locator('input[type=password]').press('Enter');
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
});

test('a long text is shown in part and copied as a whole, and the frame does not tell its length', async ({
  page,
}) => {
  const heights: number[] = [];
  for (const pages of [1, 300]) {
    const { frame, ui } = await open(page);
    const bytes = collect(generatePdf({ kind: 'text', pages, bytes: 2000 * pages, label: 'Long' }));
    await chooseFiles(frame, [file('long.pdf', bytes)]);
    await press(ui.start);
    await expect(ui.text).toBeVisible(WORK);
    // Not the height of the document, which is that of the frame until the page has made it smaller.
    heights.push(await frame.evaluate(() => document.querySelector('.job')?.clientHeight ?? 0));
    const whole = await copied(frame, () => press(ui.copy));
    expect(whole).toContain(`Long page ${String(pages)}`);
    expect((await ui.text.textContent())?.length).toBeLessThan(25_000);
  }
  expect(heights[0]).toBeGreaterThan(0);
  expect(heights[0]).toBe(heights[1]);
});
