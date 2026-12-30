import { expect, test, type Page } from '@playwright/test';
import { createTranslator, isLocale, locales } from '@pdf-tools/i18n';
import { openTool, toolPages } from './frame.ts';

/**
 * A file of another type is skipped, and a sentence says so. On a page without a file it stands inside the
 * tool, whose size stays as it was, so that the page around it learns nothing (docs/tools/workspace.md).
 */
const other = { name: 'notes.xyz', mimeType: 'text/plain', buffer: Buffer.from('x') };
/** The tool that reads scans has another one for its languages. */
const SAYS = '.says > [role=status]';
const windows = [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
];

/** How much of the sentence can be seen, in the window of the frame, and what it covers. */
const seen = (page: Page) =>
  page
    .frameLocator('#tool-frame iframe')
    .locator(SAYS)
    .evaluate((status) => {
      const range = document.createRange();
      range.selectNodeContents(status);
      const text = range.getBoundingClientRect();
      const covered = [...document.querySelectorAll('label.button, .hint, .picker-promise, h2')]
        .filter((one) => !status.contains(one) && getComputedStyle(one).visibility === 'visible')
        .filter((one) => {
          const box = one.getBoundingClientRect();
          return box.width > 0 && box.top < text.bottom && box.bottom > text.top;
        });
      const isInside =
        text.top >= 0 &&
        text.bottom <= innerHeight &&
        text.left >= 0 &&
        text.right <= document.documentElement.clientWidth;
      return { isInside, covered: covered.map((one) => one.textContent) };
    });

/** Those that look different before there is a file run in every browser. */
const looks = ['merge', 'compare', 'ocr'];

for (const { id, locale, path } of toolPages)
  test(`${path}: the sentence about a skipped file is in view${looks.includes(id) ? ' @cross' : ''}`, async ({
    page,
  }) => {
    const t = createTranslator(locale);
    const box = page.locator('#tool-frame iframe');
    const sizes = async () => {
      const found = [];
      for (const window of windows) {
        await page.setViewportSize(window);
        found.push(await box.boundingBox());
      }
      return found;
    };
    const frame = await openTool(page, path);
    const before = await sizes();
    await page.evaluate(() => {
      const heard: unknown[] = [];
      Object.assign(window, { heard });
      addEventListener('message', ({ data }) => heard.push(data));
    });
    await frame.locator('input[type=file]').first().setInputFiles(other);
    await expect(frame.locator(SAYS)).toHaveText(t('files.wrongType', { count: 1 }));
    for (const window of windows) {
      await page.setViewportSize(window);
      expect(await seen(page), String(window.width)).toEqual({ isInside: true, covered: [] });
    }
    expect(await sizes()).toEqual(before);
    const heard = await page.evaluate(() => (window as unknown as { heard: unknown[] }).heard);
    expect(heard).toEqual([]);
  });

test('the longest of these sentences has room on a phone in every language @cross', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const path = toolPages.find(({ id, locale }) => id === 'merge' && locale === 'en')?.path ?? '';
  const frame = await openTool(page, path);
  await frame.locator('input[type=file]').first().setInputFiles(other);
  const status = frame.locator(SAYS);
  await expect(status).not.toBeEmpty();
  for (const locale of Object.keys(locales).filter(isLocale)) {
    const t = createTranslator(locale);
    for (const text of [
      t('files.wrongType', { count: 12 }),
      t('files.tooLarge', { limit: '500 MB' }),
      t('files.tooLargeOne', { limit: '500 MB' }),
    ]) {
      await status.evaluate((element, words) => {
        element.textContent = words;
      }, text);
      expect(await seen(page), text).toEqual({ isInside: true, covered: [] });
    }
  }
});
