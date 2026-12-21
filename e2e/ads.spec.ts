import { expect, test, type Page } from '@playwright/test';
import { createTranslator } from '@pdf-tools/i18n';
import { adsOrigin } from '../playwright.config.ts';
import { toolPages } from './frame.ts';
import { config } from './site.ts';

/**
 * The layout rules of D-026, on a build with FEATURE_ADS=true. No ad provider is involved: the
 * test itself puts a frame of its own into each slot.
 */
const { adMinDistancePx, slots } = config.ads;
const names = Object.keys(slots);
const viewports = [
  ['desktop', 1280, 800],
  ['tablet', 768, 1024],
  ['mobile', 320, 640],
] as const;

const boxesOf = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-ad-slot], #tool-frame, main > *')].map((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { slot: element.getAttribute('data-ad-slot'), id: element.id, x, y, width, height };
    }),
  );

for (const { path, locale } of toolPages) {
  for (const [name, width, height] of viewports) {
    test(`${path} keeps ads away from the tool on ${name}`, async ({ page, browserName }) => {
      await page.setViewportSize({ width, height });
      await page.goto(adsOrigin + path);
      const frame = page.frameLocator('#tool-frame iframe');
      await expect(frame.locator('input[type=file]')).toBeAttached();
      await expect(page.locator('#tool-frame iframe')).toHaveAttribute('data-status', 'idle');

      const before = await boxesOf(page);
      const tool = before.find(({ id }) => id === 'tool-frame');
      const found = before.filter(({ slot }) => slot !== null);
      expect(found.map(({ slot }) => slot)).toEqual(names);
      if (tool === undefined) throw new Error('The page has no tool');
      for (const box of found) {
        const gap = Math.max(
          box.y - (tool.y + tool.height),
          tool.y - (box.y + box.height),
          box.x - (tool.x + tool.width),
          tool.x - (box.x + box.width),
        );
        expect(gap, box.slot ?? '').toBeGreaterThanOrEqual(adMinDistancePx);
      }

      for (const slot of names) {
        const element = page.locator(`[data-ad-slot=${slot}]`);
        await expect(element.getByText(createTranslator(locale)('ad.label'))).toBeVisible();
        const [spaceWidth, spaceHeight] = slots[slot]?.[name] ?? [0, 0];
        const space = await element.locator('[data-ad-space]').boundingBox();
        expect([space?.width, space?.height]).toEqual([spaceWidth, spaceHeight]);
        // Neither the slot nor anything around it may follow the reader or lie on top.
        const positions = await element.evaluate((node) => {
          const all: string[] = [];
          for (let at: Element | null = node; at; at = at.parentElement) {
            all.push(getComputedStyle(at).position);
          }
          return all;
        });
        expect(positions.filter((position) => position !== 'static')).toEqual([]);
      }

      // A creative that is larger than its slot, as some are.
      const filledAt = await page.evaluate(() => {
        const now = performance.now();
        for (const space of document.querySelectorAll('[data-ad-space]')) {
          const creative = document.createElement('iframe');
          creative.setAttribute('sandbox', '');
          creative.title = 'Test';
          creative.width = '970';
          creative.height = '600';
          creative.srcdoc = '<body style="background: orange">Test';
          space.append(creative);
        }
        return now;
      });
      await page.waitForTimeout(300);
      expect(await boxesOf(page)).toEqual(before);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);

      if (browserName === 'chromium') {
        // Scrolls to the slots, since only shifts on the screen count.
        await page.locator('[data-ad-slot]').last().scrollIntoViewIfNeeded();
        const shift = await page.evaluate(
          (since) =>
            new Promise<number>((resolve) => {
              let sum = 0;
              new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                  const { value, startTime } = entry as PerformanceEntry & { value: number };
                  if (startTime >= since) sum += value;
                }
              }).observe({ type: 'layout-shift', buffered: true });
              setTimeout(() => {
                resolve(sum);
              }, 200);
            }),
          filledAt,
        );
        expect(shift).toBe(0);
      }
    });
  }

  test(`${path} has no trace of ads by default`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('[data-ad-slot]')).toHaveCount(0);
    await expect(page.getByText(createTranslator(locale)('ad.label'), { exact: true })).toHaveCount(
      0,
    );
    const gaps = await page.evaluate(() =>
      [...document.querySelectorAll('main > *')]
        .filter((element) => element.getBoundingClientRect().height > 0)
        .map((element, index, all) => {
          const previous = all[index - 1]?.getBoundingClientRect().bottom;
          return previous === undefined ? 0 : element.getBoundingClientRect().top - previous;
        }),
    );
    expect(Math.max(...gaps)).toBeLessThan(adMinDistancePx);
  });
}
