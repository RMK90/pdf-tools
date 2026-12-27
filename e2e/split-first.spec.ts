import { expect, test } from '@playwright/test';
import { createTranslator, locales, type Locale } from '@pdf-tools/i18n';
import { unzipSync } from 'fflate';
import { chooseFiles, openTool, pdfFile, resultLink, toolPages } from './frame.ts';
import { download, open, openPdf, pageNumbers, press, tool } from './pages-ui.ts';

/** What someone does who has never seen this tool: one cut, one button. */
const tenPages = () => pdfFile('report.pdf', 10);

for (const locale of Object.keys(locales) as Locale[]) {
  for (const [width, height] of [
    [1280, 900],
    [390, 844],
  ] as const) {
    test(`split, ${locale}, ${String(width)} wide: one click between two pages and one on the button`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const { frame, ui } = await open(page, tool('split', locale), locale, 'split', tenPages());
      const isTouch = await frame.evaluate(() => matchMedia('(pointer: coarse)').matches);
      const hint = frame.locator('.split-hint');
      await expect(hint).toHaveText(ui.t(isTouch ? 'parts.hint.tap' : 'parts.hint'));
      await expect(hint).toBeInViewport();
      await expect(ui.start).toBeDisabled();
      await expect(frame.locator('.start-says')).toHaveText(ui.t('parts.needsCut'));

      const gap = frame.getByRole('button', { name: ui.t('parts.cut', { page: 3 }), exact: true });
      await expect(gap).toBeInViewport({ ratio: 1 });
      await expect(gap).toHaveAttribute('aria-pressed', 'false');
      await press(gap);
      await expect(gap).toHaveAttribute('aria-pressed', 'true');
      await expect(ui.start).toBeInViewport({ ratio: 1 });
      await press(ui.start);

      const { name, bytes } = await download(page, resultLink(frame));
      expect(name).toBe('report-split.zip');
      const files = unzipSync(new Uint8Array(bytes));
      expect(
        Object.entries(files).map(([file, content]) => [file, pageNumbers(openPdf(content))]),
      ).toEqual([
        ['report-part-1.pdf', [1, 2, 3]],
        ['report-part-2.pdf', [4, 5, 6, 7, 8, 9, 10]],
      ]);
    });
  }
}

for (const locale of Object.keys(locales) as Locale[]) {
  for (const [id, how] of [
    ['add-text', 'text.how'],
    ['header-footer', 'header.how'],
  ] as const) {
    test(`${id}, ${locale}: a finger taps, and a mouse clicks`, async ({ page }) => {
      const found = toolPages.find((one) => one.id === id && one.locale === locale);
      const frame = await openTool(page, found?.path);
      await chooseFiles(frame, [tenPages()]);
      const isTouch = await frame.evaluate(() => matchMedia('(pointer: coarse)').matches);
      const said = createTranslator(locale)(isTouch ? `${how}.tap` : how);
      await expect(frame.getByText(said, { exact: true })).toBeVisible();
    });
  }
}
