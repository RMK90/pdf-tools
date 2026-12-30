import { rmSync, writeFileSync } from 'node:fs';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createSays, createTranslator, isLocale, locales, toolContent } from '@pdf-tools/i18n';
import { formatBytes } from '../packages/ui/src/format.ts';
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

/** The tool that takes any file skips those that are too large. */
const dropTooLarge = (frame: Frame) =>
  frame.evaluate(() => {
    // Claims a size without needing the memory.
    const file = new File(['x'], 'huge.bin');
    Object.defineProperty(file, 'size', { value: 500_000_001 });
    const transfer = new DataTransfer();
    Object.defineProperty(transfer, 'files', { value: [file] });
    document.body.dispatchEvent(
      Object.defineProperty(new DragEvent('drop', { bubbles: true }), 'dataTransfer', {
        value: transfer,
      }),
    );
  });

/** Those that look different before there is a file run in every browser. */
const looks = ['merge', 'compare', 'ocr', 'zip'];

for (const { id, locale, path, tool } of toolPages)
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
    if (tool?.accepts.includes('*/*') === true) {
      await dropTooLarge(frame);
      const limit = formatBytes(locale, tool.limits.maxBytes);
      await expect(frame.locator(SAYS)).toHaveText(t('files.tooLarge', { limit }));
    } else {
      await frame.locator('input[type=file]').first().setInputFiles(other);
      await expect(frame.locator(SAYS)).toHaveText(t('files.wrongType', { count: 1 }));
    }
    for (const window of windows) {
      await page.setViewportSize(window);
      expect(await seen(page), String(window.width)).toEqual({ isInside: true, covered: [] });
    }
    expect(await sizes()).toEqual(before);
    const heard = await page.evaluate(() => (window as unknown as { heard: unknown[] }).heard);
    // That files are too large in all is an error, which the page around it may know.
    expect(heard).toEqual(
      tool?.accepts.includes('*/*') === true
        ? [{ type: 'status', status: 'error', code: 'too-large' }]
        : [],
    );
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

/** As a folder that was dropped: it has a name and no type, and cannot be read. */
async function chooseUnreadable(frame: Frame, path: string) {
  writeFileSync(path, 'x');
  const other = await frame.evaluateHandle(() => {
    const input = document.createElement('input');
    input.type = 'file';
    return input;
  });
  await other.setInputFiles(path);
  rmSync(path);
  await frame
    .locator('input[type=file]')
    .first()
    .evaluate((input: HTMLInputElement, from) => {
      input.files = from.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, other);
}

// These files are in the list, with the sentence beside the name, and can be removed there.
for (const { id, locale, path } of toolPages.filter(({ id }) => ['zip', 'unzip'].includes(id)))
  for (const window of windows)
    test(`${path}, ${String(window.width)}: what is wrong with a file is in view beside it @cross`, async ({
      page,
    }, info) => {
      await page.setViewportSize(window);
      const says = createSays(locale, toolContent[id]?.labels[locale].says);
      const frame = await openTool(page, path);
      if (id === 'zip') await chooseUnreadable(frame, info.outputPath('a-folder'));
      else {
        const wrong = { name: 'wrong.zip', mimeType: 'application/zip', buffer: other.buffer };
        await frame.locator('input[type=file]').first().setInputFiles(wrong);
      }
      const sentence = frame.locator('.source .problem, .zip-files .problem');
      await expect(sentence).toHaveText(says(id === 'zip' ? 'folder' : 'notAZip'));
      await expect(sentence).toBeInViewport({ ratio: 1 });
      await expect(frame.locator('[data-action=start]')).toBeDisabled();
    });
