import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { tools } from '@pdf-tools/tools';
import { download, openTool, pressSave, resultLink, toolPages } from './frame.ts';
import { realFiles, type RealFile } from './real-files.ts';

/**
 * The main way of every tool, once in each browser, with a file of the size that people have
 * (docs/TESTING.md, "The main way with a real file"). Forms failed in Safari for a week, on the public site:
 * ours were too small to show it.
 */
const WORK = { timeout: 60_000 };
/** The first bytes of a file, in hexadecimal digits. A text has none of its own. */
const beginnings: Readonly<Record<Extract<RealFile['gives'], string>, string>> = {
  pdf: '255044462d',
  zip: '504b0304',
  jpg: 'ffd8ff',
  png: '89504e47',
  text: '',
};

for (const { id } of tools) {
  const path = toolPages.find((one) => one.id === id && one.locale === 'en')?.path;
  test(`${id}: the main way with a file as people have them @cross`, async ({ page }, info) => {
    test.setTimeout(120_000);
    const real = realFiles[id];
    if (real === undefined) throw new Error(`Add ${id} to e2e/real-files.ts`);
    const folder = info.outputPath('files');
    mkdirSync(folder, { recursive: true });
    const files = await real.files(folder);
    const frame = await openTool(page, path);
    await real.before?.(frame);
    await frame.locator('input[type=file]').first().setInputFiles(files);
    if (real.startsItself !== true) {
      await expect(frame.locator('[data-file]')).toHaveCount(files.length, WORK);
      await expect(frame.locator('[data-file=opening]')).toHaveCount(0, WORK);
      await real.prepare?.(frame);
      if (id === 'edit-pdf') await pressSave(frame);
      else {
        const start = frame.locator('[data-action=start]');
        await expect(start).toBeEnabled(WORK);
        await start.click();
      }
    }
    const { gives } = real;
    if (typeof gives !== 'string') {
      await expect(frame.getByText(gives.says, { exact: true })).toBeVisible(WORK);
      await expect(frame.locator('.stage[data-drawn=true]').first()).toBeVisible(WORK);
      return;
    }
    await expect(resultLink(frame)).toBeVisible(WORK);
    await expect(frame.getByRole('alert').locator('.problem')).toHaveCount(0);
    const bytes = await download(page, frame);
    expect(bytes.length).toBeGreaterThan(1000);
    expect(bytes.toString('hex', 0, 8)).toMatch(new RegExp(`^${beginnings[gives]}`));
  });
}
