import { expect, test } from '@playwright/test';
import { createTranslator, locales } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import { chooseFiles, download, merge, openTool, pdfFile, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';

for (const { path, locale } of toolPages) {
  test(`${path} merges two files without any network activity`, async ({ page }) => {
    const t = createTranslator(locale);
    let frame = page.mainFrame();
    let merged: Uint8Array = new Uint8Array();

    await expectNoNetwork(page, {
      async load() {
        frame = await openTool(page, path);
        await chooseFiles(frame, [pdfFile('one.pdf', 2), pdfFile('ملف اثنان.pdf', 3)]);
      },
      async operate() {
        await merge(frame);
        await expect(frame.getByRole('status')).toHaveText(t('merge.done'));
        merged = await download(page, frame);
      },
    });

    await expect(frame.locator('html')).toHaveAttribute('lang', locale);
    await expect(frame.locator('html')).toHaveAttribute('dir', locales[locale].dir);
    await expect(frame.locator('li bdi')).toHaveText(['one.pdf', 'ملف اثنان.pdf']);
    await expect(page.locator('#tool-frame iframe')).toHaveAttribute('data-status', 'done');

    const result = mupdf.Document.openDocument(new Uint8Array(merged), 'application/pdf');
    expect(result.countPages()).toBe(5);
    expect(result.loadPage(0).toStructuredText('').asText()).toContain('one.pdf page 1 line 1');
  });

  test(`${path} explains why a file cannot be merged`, async ({ page }) => {
    const frame = await openTool(page, path);
    const broken = { ...pdfFile('broken.pdf', 1), buffer: Buffer.from('not a document') };
    await chooseFiles(frame, [pdfFile('one.pdf', 1), broken]);
    await frame.locator('button').click();
    await expect(frame.getByRole('status')).toHaveText(createTranslator(locale)('error.not-a-pdf'));

    // The tool works again afterwards.
    await chooseFiles(frame, [pdfFile('one.pdf', 1), pdfFile('two.pdf', 1)]);
    await merge(frame);
  });
}
