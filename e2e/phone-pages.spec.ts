import { locales, type Locale } from '@pdf-tools/i18n';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { pdfFile } from './frame.ts';
import { open, swipe, tool } from './pages-ui.ts';

/** On a phone the pages of a file scroll with the page itself, and nothing scrolls in it. */
const both = Object.keys(locales) as Locale[];
const COLUMNS = {
  'extract-pages': 3,
  'delete-pages': 3,
  reorder: 3,
  // The direction of a page has to be readable.
  rotate: 2,
  'pdf-to-images': 3,
} as const;

/** The boxes that can scroll and hold more than they show, apart from the page itself. */
const within = (frame: Frame) =>
  frame.evaluate(() =>
    [...document.querySelectorAll('body, body *')]
      .filter((box) => /auto|scroll/.test(getComputedStyle(box).overflowY))
      .filter((box) => box.scrollHeight > box.clientHeight + 1)
      .map((box) => box.className),
  );

const scrolled = (frame: Frame) => frame.evaluate(() => document.documentElement.scrollTop);

for (const locale of both) {
  for (const [id, columns] of Object.entries(COLUMNS)) {
    test(`${id}, ${locale}, on a phone: the page scrolls, and nothing in it`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const { frame, ui } = await open(
        page,
        tool(id, locale),
        locale,
        id,
        pdfFile('report.pdf', 40),
      );
      await expect(frame.locator('.page-row').first().locator('.page-cell')).toHaveCount(columns);
      expect(await within(frame)).toEqual([]);
      await expect(ui.start).toBeInViewport({ ratio: 1 });
      await frame.locator('.page-scroller').evaluate((box) => {
        const { bottom } = box.getBoundingClientRect();
        document.documentElement.scrollTop += bottom - innerHeight + 100;
      });
      await expect(frame.locator('[data-position="39"]')).toBeInViewport({ ratio: 0.9 });
      await expect(ui.start).toBeInViewport({ ratio: 1 });
      expect(await within(frame)).toEqual([]);
    });
  }
}

/** Presses with a finger, and moves it only once the page is picked up. */
async function hold(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
  frame: Frame,
  during?: () => Promise<void>,
) {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    });
  await touch('touchStart', from.x, from.y);
  await expect(frame.locator('.page-carried')).toBeVisible();
  for (let step = 1; step <= 8; step++) {
    const part = step / 8;
    await touch('touchMove', from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part);
  }
  await during?.();
  await touch('touchEnd', to.x, to.y);
}

test.describe('press and hold, and the page that scrolls', () => {
  test.beforeEach(({ isMobile }) => {
    test.skip(!isMobile, 'A touch screen');
  });

  const middle = async (frame: Frame, position: number) => {
    const box = await frame.locator(`[data-position="${String(position)}"]`).boundingBox();
    if (box === null) throw new Error('Not to be seen');
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const start = (page: Page) =>
    open(page, tool('reorder'), 'en', 'reorder', pdfFile('report.pdf', 40));

  test('a finger that moves at once scrolls, and moves no page', async ({ page }) => {
    const { frame, ui } = await start(page);
    const from = await middle(frame, 4);
    await swipe(page, from, { x: from.x, y: from.y - 200 });
    await expect.poll(() => scrolled(frame)).toBeGreaterThan(100);
    await expect(frame.locator('.page-carried')).toHaveCount(0);
    await expect(frame.locator('.page-was')).toHaveCount(0);
    await expect(ui.start).toBeInViewport({ ratio: 1 });
  });

  test('a finger that rests first carries the page, which stays where it is', async ({ page }) => {
    const { frame, ui } = await start(page);
    const before = await scrolled(frame);
    await hold(page, await middle(frame, 0), await middle(frame, 4), frame);
    await expect(ui.status).toHaveText(ui.t('pages.moved', { page: 1, position: 5, total: 40 }));
    expect(await scrolled(frame)).toBe(before);
  });

  test('held near the button at the end, it scrolls on, and lands far down', async ({ page }) => {
    const { frame, ui } = await start(page);
    const bar = await frame.locator('.start').boundingBox();
    const from = await middle(frame, 0);
    await hold(page, from, { x: from.x, y: (bar?.y ?? 0) - 20 }, frame, async () => {
      await expect.poll(() => scrolled(frame)).toBeGreaterThan(600);
    });
    // Further down than the first window reaches.
    expect(Number(await ui.cell(1).getAttribute('data-position'))).toBeGreaterThan(9);
  });
});
