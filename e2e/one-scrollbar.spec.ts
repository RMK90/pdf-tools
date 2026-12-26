import { locales, type Locale } from '@pdf-tools/i18n';
import { expect, test, type Frame } from '@playwright/test';
import { chooseFiles, openTool, pdfFile, toolPages, unfold } from './frame.ts';
import { open, tool } from './pages-ui.ts';
import { filesFor } from './tool-files.ts';

/** Beside the page, one thing scrolls at most, see docs/tools/workspace.md. */
const both = Object.keys(locales) as Locale[];
const WORK = { timeout: 30_000 };

/** The boxes in the side panel, itself included, that hold more than they show. */
const scrolling = (frame: Frame) =>
  frame.evaluate(() => {
    const side = document.querySelector('.workspace-side');
    if (side === null) return [];
    return [side, ...side.querySelectorAll('*')]
      .filter((box) => /auto|scroll/.test(getComputedStyle(box).overflowY))
      .filter((box) => box.scrollHeight > box.clientHeight + 1)
      .map((box) => box.className);
  });

for (const locale of both) {
  for (const [width, height] of [
    [1280, 900],
    [1920, 1080],
  ] as const) {
    test(`split, ${locale}, ${String(width)} x ${String(height)}: three files fit, and of twelve only their list scrolls`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const { frame, ui } = await open(
        page,
        tool('split', locale),
        locale,
        'split',
        pdfFile('report.pdf', 12),
      );
      const rows = frame.locator('.part-row');
      const divide = async (every: number, files: number) => {
        await frame.locator('[data-way=every] input[type=radio]').check();
        await frame.getByLabel(ui.t('parts.everyCount'), { exact: true }).fill(String(every));
        await frame.locator('.way-content .button').click();
        await expect(ui.start).toBeEnabled();
        await expect(rows.first()).toHaveAttribute('aria-setsize', String(files));
      };
      await divide(4, 3);
      for (const way of ['every', 'pages', 'bookmarks', 'size']) {
        await frame.locator(`[data-way=${way}] input[type=radio]`).check();
        await expect.poll(() => scrolling(frame), way).toEqual([]);
      }
      await expect(rows).toHaveCount(3);
      // All of the last row can be seen, above the button.
      await expect(rows.last()).toBeInViewport({ ratio: 1 });
      await expect(ui.start).toBeInViewport({ ratio: 1 });
      for (const title of await rows.locator('.part-title').all()) {
        await expect(title).toContainText(ui.t('parts.file', { number: 1 }).replace('1', ''));
        expect(await title.evaluate((box) => box.scrollWidth <= box.clientWidth)).toBe(true);
      }
      // Five pages stand in a row beside it, at least.
      const columns = await frame.locator('.page-grid').getAttribute('aria-colcount');
      expect(Number(columns)).toBeGreaterThanOrEqual(5);

      await divide(1, 12);
      await expect.poll(() => scrolling(frame)).toEqual(['part-scroller']);
      await frame.locator('.part-scroller').evaluate((list) => {
        list.scrollTop = list.scrollHeight;
      });
      await expect(frame.locator('[data-part-row="11"]')).toBeInViewport({ ratio: 1 });
      await expect(ui.start).toBeInViewport({ ratio: 1 });
    });
  }
}

for (const height of [900, 640]) {
  for (const { id, path } of toolPages.filter((page) => page.locale === 'en')) {
    test(`${id}: one thing scrolls at most beside the page, in a window ${String(height)} high`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height });
      const frame = await openTool(page, path);
      await chooseFiles(frame, id === 'split' ? [pdfFile('report.pdf', 40)] : filesFor(id));
      await expect(frame.locator('[data-view]:visible').first()).toBeVisible(WORK);
      if (id === 'split') await frame.locator('.way-content .button').click();
      const counted = async () => (await scrolling(frame)).length;
      await expect.poll(counted).toBeLessThanOrEqual(1);
      if ((await frame.locator('details[data-fold]').count()) > 0) await unfold(frame);
      await expect.poll(counted).toBeLessThanOrEqual(1);
      const start = frame.locator('[data-action=start]');
      // It needs a password first, and its result has no list.
      if (id === 'protect' || !(await start.isEnabled())) return;
      await start.click();
      await expect(frame.locator('.job[data-result], .job[data-answer]').first()).toBeVisible(WORK);
      await expect.poll(counted).toBeLessThanOrEqual(1);
    });
  }
}

test('the pages of a folded grid are drawn as the panel around them scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const path = toolPages.find(({ id, locale }) => id === 'crop' && locale === 'en')?.path;
  const frame = await openTool(page, path);
  await chooseFiles(frame, [pdfFile('long.pdf', 300)]);
  await unfold(frame);
  const cells = frame.locator('.page-cell');
  await expect(cells.first()).toBeVisible();
  // Only those in view and a few more.
  expect(await cells.count()).toBeLessThan(60);
  await frame.locator('.workspace-side').evaluate((side) => {
    side.scrollTop = side.scrollHeight;
  });
  await expect(frame.locator('.page-cell[data-position="299"]')).toBeInViewport();
  // The keys bring a page into view, too.
  await frame.locator('.page-cell[data-position="299"]').focus();
  await page.keyboard.press('Control+Home');
  await expect(frame.locator('.page-cell[data-position="0"]')).toBeInViewport();
});
