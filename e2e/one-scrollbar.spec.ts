import { expect, test, type Frame } from '@playwright/test';
import { openComments } from './editor-ui.ts';
import { chooseFiles, openTool, pdfFile, toolPages, unfold } from './frame.ts';
import { measured } from './measure-step.ts';
import { chooseWay, hideFiles, open, showFiles, tool } from './pages-ui.ts';
import { READ, scan, scanFile } from './scan-ui.ts';
import { filesFor } from './tool-files.ts';
import { toolLocales } from './site.ts';

/** Beside the page, one thing scrolls at most, see docs/tools/workspace.md. */
const both = toolLocales;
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
    test(`split, ${locale}, ${String(width)} x ${String(height)}: three files fit, and of many only their list scrolls`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const { frame, ui } = await open(
        page,
        tool('split', locale),
        locale,
        'split',
        pdfFile('report.pdf', 24),
      );
      const rows = frame.locator('.cut-file');
      await chooseWay(frame, 'every');
      const divide = async (every: number, files: number) => {
        await frame.getByLabel(ui.t('parts.everyCount'), { exact: true }).fill(String(every));
        await expect(rows.first()).toHaveAttribute('aria-setsize', String(files));
      };
      const threeFit = async () => {
        await expect(rows).toHaveCount(3);
        // All of the last row can be seen, above the button.
        await expect(rows.last()).toBeInViewport({ ratio: 1 });
        await expect(ui.start).toBeInViewport({ ratio: 1 });
        expect(await scrolling(frame)).toEqual([]);
      };
      await divide(8, 3);
      await threeFit();
      // Five pages stand in a row beside it, at least.
      const columns = await frame.locator('.page-grid').getAttribute('data-columns');
      expect(Number(columns)).toBeGreaterThanOrEqual(5);
      await divide(1, 24);
      await expect.poll(() => scrolling(frame)).toEqual(['part-scroller']);
      await frame.locator('.part-scroller').evaluate((list) => {
        list.scrollTop = list.scrollHeight;
      });
      await expect(frame.locator('[data-cut-file="23"]')).toBeInViewport({ ratio: 1 });
      await expect(ui.start).toBeInViewport({ ratio: 1 });

      // The same where pages are picked for each file, with its name in full.
      await chooseWay(frame, 'pick');
      const picked = frame.locator('.part-row');
      await expect(picked.first()).toHaveAttribute('aria-setsize', '24');
      await expect.poll(() => scrolling(frame)).toEqual(['part-scroller']);
      await chooseWay(frame, 'every');
      await divide(8, 3);
      await chooseWay(frame, 'pick');
      await expect(picked).toHaveCount(3);
      await expect(picked.last()).toBeInViewport({ ratio: 1 });
      expect(await scrolling(frame)).toEqual([]);
      for (const title of await picked.locator('.part-title').all()) {
        await expect(title).toContainText(ui.t('parts.file', { number: 1 }).replace('1', ''));
        expect(await title.evaluate((box) => box.scrollWidth <= box.clientWidth)).toBe(true);
      }
    });
  }

  test(`split, ${locale}, on a phone: the page scrolls, and nothing in it`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { frame, ui } = await open(
      page,
      tool('split', locale),
      locale,
      'split',
      pdfFile('report.pdf', 40),
    );
    /** The boxes that can scroll and hold more than they show, apart from the page itself. */
    const within = () =>
      frame.evaluate(() =>
        [...document.querySelectorAll('body, body *')]
          .filter((box) => /auto|scroll/.test(getComputedStyle(box).overflowY))
          .filter((box) => box.scrollHeight > box.clientHeight + 1)
          .map((box) => box.className),
      );
    await expect(frame.locator('.page-row').first().locator('.page-cell')).toHaveCount(3);
    for (const way of ['cuts', 'every', 'pages', 'pick'] as const) {
      await chooseWay(frame, way);
      await expect.poll(within, way).toEqual([]);
      await expect(ui.start).toBeInViewport({ ratio: 1 });
    }
    // The last pages are drawn as the page scrolls, and the button stays.
    await frame.evaluate(() => {
      document.documentElement.scrollTop = document.documentElement.scrollHeight;
    });
    await expect(frame.locator('[data-position="39"]')).toBeInViewport({ ratio: 0.9 });
    await expect(ui.start).toBeInViewport({ ratio: 1 });
    // The list lies over the page, which does not scroll meanwhile.
    await showFiles(frame);
    await expect.poll(within).toEqual(['part-body']);
    expect(await frame.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe(
      'hidden',
    );
    await hideFiles(frame);
    await expect(frame.locator('[data-files]')).toBeFocused();
  });
}

for (const height of [900, 640]) {
  for (const { id, path } of toolPages.filter((page) => page.locale === 'en')) {
    test(`${id}: one thing scrolls at most beside the page, in a window ${String(height)} high`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height });
      const frame = await openTool(page, path);
      if (id === 'ocr') {
        await frame.locator('input[type=file]').setInputFiles([await scanFile([scan('english')])]);
        await expect(frame.locator('.job[data-result]')).toBeVisible(READ);
        await expect.poll(async () => (await scrolling(frame)).length).toBeLessThanOrEqual(1);
        return;
      }
      await chooseFiles(frame, id === 'split' ? [pdfFile('report.pdf', 40)] : filesFor(id));
      // The editor has all of the window. Its pages scroll, and each panel beside them by itself.
      if (id === 'edit-pdf') {
        await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
        await openComments(frame);
        await expect(frame.locator('.comments-panel')).toBeVisible();
        const areas = ['.stage-scroller', '.side-panel', '.comments-panel'];
        const scrolled = () =>
          frame.evaluate((known) => {
            const boxes = [...document.querySelectorAll('*')].filter(
              (box) =>
                box.scrollHeight > box.clientHeight + 1 &&
                (box === document.documentElement ||
                  /auto|scroll/.test(getComputedStyle(box).overflowY)),
            );
            return {
              elsewhere: boxes
                .filter((box) => box.closest(known.join()) === null)
                .map((box) => box.className || box.tagName),
              most: Math.max(
                ...known.map((area) => boxes.filter((box) => box.closest(area) !== null).length),
              ),
            };
          }, areas);
        await expect.poll(scrolled).toEqual({ elsewhere: [], most: 1 });
        return;
      }
      await expect(frame.locator('[data-view]:visible').first()).toBeVisible(WORK);
      if (id === 'split') await chooseWay(frame, 'pages');
      const counted = async () => (await scrolling(frame)).length;
      await expect.poll(counted).toBeLessThanOrEqual(1);
      if ((await frame.locator('details[data-fold]').count()) > 0) await unfold(frame);
      await expect.poll(counted).toBeLessThanOrEqual(1);
      // What was folded away, and below the result, can be pressed as easily. One height is enough for it.
      const arePressed = async () => {
        if (height !== 900 || id === 'edit-pdf') return;
        expect.soft((await measured(frame)).small).toEqual([]);
      };
      await arePressed();
      const start = frame.locator('[data-action=start]');
      // It needs a password first, and its result has no list.
      if (id === 'protect' || !(await start.isEnabled())) return;
      await start.click();
      await expect(frame.locator('.job[data-result], .job[data-answer]').first()).toBeVisible(WORK);
      await expect.poll(counted).toBeLessThanOrEqual(1);
      await arePressed();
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
