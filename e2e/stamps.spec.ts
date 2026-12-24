import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, locales, toolContent, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import { fixture } from '../fixtures/index.ts';
import { writtenLines } from '../fixtures/written-text.ts';
import { chooseFiles, openTool, pdfFile, resultLink, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press, tick } from './pages-ui.ts';

/** Watermarks, page numbers, headers and footers, see docs/tools/stamps.md. */
const both = Object.keys(locales) as Locale[];
const WORK = { timeout: 30_000 };
const ids = ['watermark', 'page-numbers', 'header-footer'] as const;

function controls(frame: Frame, locale: Locale, id: string) {
  const t = createTranslator(locale);
  const labels = toolContent[id]?.labels[locale];
  if (labels === undefined) throw new Error(`The tool "${id}" has no texts`);
  const text = (name: string) => labels.options[name]?.label ?? '';
  return {
    t,
    labels,
    start: frame.locator('[data-action=start]'),
    stage: frame.locator('.stage'),
    shown: frame.locator('[data-stamp]'),
    later: frame.locator('[data-page=later]'),
    field: (name: string) => frame.getByLabel(text(name), { exact: true }),
    choice: (name: string, choice: string) =>
      frame
        .getByRole('group', { name: text(name), exact: true })
        .getByRole('radio', { name: labels.options[name]?.choices?.[choice] ?? '', exact: true }),
  };
}
type Ui = ReturnType<typeof controls>;

async function open(
  page: Page,
  id: string,
  locale: Locale = 'en',
  file = pdfFile('report.pdf', 3),
) {
  const path = toolPages.find((item) => item.id === id && item.locale === locale)?.path;
  const frame = await openTool(page, path);
  await chooseFiles(frame, [file]);
  const ui = controls(frame, locale, id);
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  return { frame, ui };
}

const textOf = (pdf: mupdf.PDFDocument, page: number) =>
  pdf.loadPage(page).toStructuredText('').asText();

async function save(page: Page, frame: Frame, ui: Ui) {
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  const { name, bytes } = await download(page, resultLink(frame));
  return { name, pdf: openPdf(bytes), bytes };
}

/** For each tool: what is entered, and what the result has to say. */
const work: Record<
  (typeof ids)[number],
  (page: Page, frame: Frame, ui: Ui, locale: Locale) => Promise<void>
> = {
  watermark: async (page, frame, ui, locale) => {
    const word = locale === 'ar' ? 'سري' : 'Secret';
    await expect(ui.start).toBeDisabled();
    await ui.field('text').fill(word);
    await expect(ui.shown).toHaveCount(1);
    // Only the second page.
    await press(frame.getByRole('gridcell').nth(1));
    await expect(ui.shown).toHaveCount(0);
    await press(ui.later);
    await expect(ui.shown).toHaveCount(1);
    const { name, pdf } = await save(page, frame, ui);
    expect(name).toBe('report-watermarked.pdf');
    expect([0, 1, 2].map((at) => textOf(pdf, at).includes(word))).toEqual([false, true, false]);
  },
  'page-numbers': async (page, frame, ui, locale) => {
    await tick(ui.choice('format', locale === 'ar' ? 'words-ar' : 'of'));
    if (locale === 'ar') await tick(ui.choice('digits', 'arabic'));
    await ui.field('firstPage').fill('2');
    await ui.field('firstPage').blur();
    await expect(ui.shown).toHaveCount(0);
    await press(ui.later);
    await expect(ui.shown).toHaveCount(1);
    const { name, pdf } = await save(page, frame, ui);
    expect(name).toBe('report-numbered.pdf');
    const expected = locale === 'ar' ? ['صفحة', '٢'] : ['2 / 2'];
    for (const part of expected) expect(textOf(pdf, 2)).toContain(part);
    expect(textOf(pdf, 0)).toBe(textOf(openPdf(pdfFile('report.pdf', 3).buffer), 0));
  },
  'header-footer': async (page, frame, ui, locale) => {
    const title = locale === 'ar' ? 'تقرير' : 'Report';
    await expect(ui.start).toBeDisabled();
    if (locale === 'ar') await tick(ui.choice('direction', 'rtl'));
    await ui.field('headerStart').fill(title);
    await ui.field('footerCenter').fill('{page} / {pages}');
    await expect(ui.shown).toHaveCount(2);
    const { name, pdf } = await save(page, frame, ui);
    expect(name).toBe('report-header-footer.pdf');
    for (const at of [0, 1, 2]) {
      expect(textOf(pdf, at)).toContain(title);
      // Read from the right in Arabic, and stored in the order it is read (D-085).
      expect(writtenLines(pdf.loadPage(at))).toContain(`${String(at + 1)} / 3`);
    }
    // The start of a line is on the right in Arabic.
    const [found] = pdf.loadPage(0).search(title, null);
    const [x = 0] = found?.[0] ?? [];
    expect(x > 300).toBe(locale === 'ar');
  },
};

for (const locale of both) {
  for (const id of ids) {
    test(`${id}, ${locale}: the pages show it, without any network activity`, async ({ page }) => {
      let frame = page.mainFrame();
      let ui = controls(frame, locale, id);
      await expectNoNetwork(page, {
        async load() {
          ({ frame, ui } = await open(page, id, locale));
        },
        operate: () => work[id](page, frame, ui, locale),
      });
    });

    test(`${id}, ${locale}: no accessibility problems, and fits the narrowest phone`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const { frame } = await open(page, id, locale);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.map(({ id: rule, nodes }) => [rule, nodes.map((node) => node.html)]),
      ).toEqual([]);
      // With wide letters too, as some systems have.
      await frame.evaluate(() => {
        const wide = new CSSStyleSheet();
        wide.replaceSync('* { font-family: Verdana, "DejaVu Sans" !important; }');
        document.adoptedStyleSheets = [wide];
      });
      const sticksOut = await frame
        .locator('fieldset[data-places] label')
        .evaluateAll((labels) => labels.filter((l) => l.scrollWidth > l.clientWidth).length);
      expect(sticksOut).toBe(0);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
    });
  }
}

test('a picture under the pages is the watermark', async ({ page }) => {
  const { frame, ui } = await open(page, 'watermark');
  await tick(ui.choice('kind', 'picture'));
  await expect(ui.start).toBeDisabled();
  const bytes = await frame.evaluate(async () => {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [200, 100];
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('No canvas');
    context.fillStyle = '#d02020';
    context.fillRect(20, 20, 160, 60);
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/png');
    });
    return [...new Uint8Array((await blob?.arrayBuffer()) ?? new ArrayBuffer())];
  });
  await frame
    .getByLabel(ui.t('stamp.picture'))
    .setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from(bytes) });
  await tick(ui.choice('position', 'middle-center'));
  await tick(ui.choice('layer', 'below'));
  await expect(ui.shown).toHaveAttribute('data-stamp', 'below');
  const { pdf } = await save(page, frame, ui);
  const pixels = pdf
    .loadPage(0)
    .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceRGB, false, true)
    .getPixels();
  let reddish = 0;
  for (let at = 0; at < pixels.length; at += 3) {
    if ((pixels[at] ?? 0) - (pixels[at + 1] ?? 0) > 30) reddish++;
  }
  expect(reddish).toBeGreaterThan(5000);
});

test('letters that no font has are refused while typing', async ({ page }) => {
  const { frame, ui } = await open(page, 'header-footer');
  await ui.field('headerEnd').fill('漢字');
  await expect(frame.getByText(ui.t('sign.noLetters'))).toBeVisible();
  await ui.field('headerEnd').fill('Kanji');
  await expect(frame.getByText(ui.t('sign.noLetters'))).toHaveCount(0);
  await ui.field('headerEnd').fill('漢字');
  await press(ui.start);
  await expect(frame.getByText(ui.t('error.unsupported-text'))).toBeVisible(WORK);
});

test('numbering that begins after the last page is explained', async ({ page }) => {
  const { frame, ui } = await open(page, 'page-numbers');
  await ui.field('firstPage').fill('9');
  await ui.field('firstPage').blur();
  await expect(frame.getByText(ui.t('stamp.pastEnd'))).toBeVisible();
  await expect(ui.start).toBeDisabled();
});

for (const [id, field] of [
  ['page-numbers', 'size'],
  ['header-footer', 'headerCenter'],
  ['watermark', 'text'],
] as const) {
  test(`${id}: works with the keyboard alone`, async ({ page }) => {
    const { frame, ui } = await open(page, id);
    await ui.field(field).focus();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('12');
    await page.keyboard.press('Tab');
    await expect(ui.shown).toHaveCount(1);
    await ui.start.focus();
    await page.keyboard.press('Enter');
    await expect(frame.getByRole('heading', { name: ui.labels.done })).toBeFocused(WORK);
  });

  test(`${id}: the result of a file that needs a password needs the same one`, async ({ page }) => {
    const pdf = openPdf(fixture('plain').make());
    const locked = pdf
      .saveToBuffer('encrypt=aes-256,user-password=secret,owner-password=other')
      .asUint8Array()
      .slice();
    const path = toolPages.find((item) => item.id === id && item.locale === 'en')?.path;
    const frame = await openTool(page, path);
    const ui = controls(frame, 'en', id);
    await chooseFiles(frame, [
      { name: 'locked.pdf', mimeType: 'application/pdf', buffer: Buffer.from(locked) },
    ]);
    await frame.getByLabel(ui.t('password.label', { name: 'locked.pdf' })).fill('secret');
    await press(frame.getByRole('button', { name: ui.t('password.submit'), exact: true }));
    await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
    await ui.field(field).fill('12');
    const { bytes } = await save(page, frame, ui);
    expect(openPdf(bytes).needsPassword()).toBe(true);
    expect(openPdf(bytes).authenticatePassword('wrong')).toBe(0);
    expect(openPdf(bytes).authenticatePassword('secret')).not.toBe(0);
  });
}

for (const locale of ['en', 'ar'] as const) {
  test(`the places are laid out like the page, in ${locale}`, async ({ page }) => {
    const { frame } = await open(page, 'page-numbers', locale);
    const places = frame.locator('fieldset[data-places]');
    const legend = await places.locator('legend').boundingBox();
    const radios = places.locator('input');
    await expect(radios).toHaveCount(6);
    const at = await radios.evaluateAll((all) =>
      all.map((radio) => {
        const { x, y } = radio.closest('.choice-item')?.getBoundingClientRect() ?? { x: 0, y: 0 };
        return [Math.round(x), Math.round(y)];
      }),
    );
    // Three above and three below, each under its own.
    const [columns, rows] = [new Set(at.map(([x]) => x)), new Set(at.map(([, y]) => y))];
    expect([columns.size, rows.size]).toEqual([3, 2]);
    const first = await radios.first().boundingBox();
    expect((legend?.y ?? 0) + (legend?.height ?? 0)).toBeLessThanOrEqual(first?.y ?? 0);
  });
}
