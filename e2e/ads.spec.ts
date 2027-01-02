import { expect, test, type Page } from '@playwright/test';
import { loadSiteConfig } from '@pdf-tools/config';
import { createTranslator } from '@pdf-tools/i18n';
import { adBuilds } from '../playwright.config.ts';
import { toolPages } from './frame.ts';
import { standInForGoogle } from './google-ads.ts';
import { isNewHome, pages, toolLocales } from './site.ts';

/**
 * The layout rules of D-026, on builds with FEATURE_ADS=true: one with every slot, one as the config
 * has it, and one with a few. A stand-in answers for the ad provider, so that Google is never asked.
 */
const builds = adBuilds.map(({ name, origin, slots }) => {
  const env = slots === undefined ? {} : { AD_SLOTS: slots };
  return { name, origin, ads: loadSiteConfig(env).ads };
});
test.beforeEach(({ context }) => standInForGoogle(context));

type Build = (typeof builds)[number];
type Screen = 'mobile' | 'tablet' | 'desktop';

const viewports = [
  ['desktop', 1280, 800],
  ['tablet', 768, 1024],
  ['mobile', 320, 640],
] as const;
/** Where the styles go over to the next kind of screen. */
const screenAt = (width: number): Screen =>
  width >= 1152 ? 'desktop' : width >= 768 ? 'tablet' : 'mobile';

const homePages = pages.filter(
  ({ id, locale }) => id === 'home' && toolLocales.some((one) => one === locale),
);
const mergePages = toolPages.filter(({ id }) => id === 'merge');
/** Pages for an exact need can be short, so what is below the tool comes close to it. */
const shortPages = pages.filter(
  ({ variant, locale }) => variant?.id === '200kb' && toolLocales.some((one) => one === locale),
);

/** The slots a page has on a screen, with the size of each, in the order of the page. */
const expectedOn = ({ ads }: Build, id: string, screen: Screen) =>
  Object.entries(ads.slots).flatMap(([name, slot]) => {
    const size = slot[screen];
    // The home page with "Open a file" has one place alone, after what was measured.
    const ofHome = isNewHome ? name === 'home-top' : name.startsWith('home-');
    const isHere = id === 'home' ? ofHome : name.startsWith('tool-');
    return isHere && slot.enabled && size !== undefined ? [{ name, size }] : [];
  });

interface Box {
  readonly slot: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly space: readonly number[];
}

/** Every slot that is shown, the box of the tool, and how far the page goes beyond the screen. */
const measure = (page: Page) =>
  page.evaluate(async () => {
    // The Arabic font can arrive late, and lines then change their height.
    await document.fonts.ready;
    const boxOf = (element: Element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x: x + scrollX, y: y + scrollY, width, height };
    };
    const tool = document.querySelector('#tool-frame');
    const { scrollWidth, clientWidth } = document.documentElement;
    return {
      slots: [...document.querySelectorAll('aside[data-ad-slot]')]
        .filter((slot) => slot.checkVisibility())
        .map((slot) => {
          const space = slot.querySelector('[data-ad-space]')?.getBoundingClientRect();
          return {
            slot: slot.getAttribute('data-ad-slot') ?? '',
            ...boxOf(slot),
            space: [space?.width ?? 0, space?.height ?? 0],
          };
        }),
      tool: tool === null ? undefined : boxOf(tool),
      blocks: [
        ...document.querySelectorAll(
          'main .hero, main section, main [data-guide], main .page > ul, main .points, footer',
        ),
      ].map(boxOf),
      overflow: scrollWidth - clientWidth,
      width: clientWidth,
    };
  });

type Rect = Pick<Box, 'x' | 'y' | 'width' | 'height'>;
/**
 * The empty space between two boxes, below zero if they overlap. To a hundredth of a pixel: Firefox
 * places boxes in fractions, so that 120 can come out as 119.99997.
 */
const gapBetween = (a: Rect, b: Rect) =>
  Math.round(
    100 *
      Math.max(
        b.y - (a.y + a.height),
        a.y - (b.y + b.height),
        b.x - (a.x + a.width),
        a.x - (b.x + b.width),
      ),
  ) / 100;

function checkLayout(
  { slots, tool, overflow, width }: Awaited<ReturnType<typeof measure>>,
  { ads }: Build,
  expected: readonly { name: string; size: readonly number[] }[],
) {
  expect(slots.map(({ slot }) => slot).sort()).toEqual(expected.map(({ name }) => name).sort());
  for (const [index, box] of slots.entries()) {
    expect(box.space, box.slot).toEqual(expected.find(({ name }) => name === box.slot)?.size);
    expect(box.x, box.slot).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, box.slot).toBeLessThanOrEqual(width);
    if (tool !== undefined) {
      expect(gapBetween(box, tool), box.slot).toBeGreaterThanOrEqual(ads.adMinDistancePx);
    }
    for (const other of slots.slice(index + 1)) {
      expect(gapBetween(box, other), `${box.slot} and ${other.slot}`).toBeGreaterThan(0);
    }
  }
  expect(overflow).toBe(0);
}

for (const build of builds) {
  for (const { path, id } of [...homePages, ...mergePages, ...shortPages]) {
    test(`${path} keeps its ads in place at every width, with ${build.name}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(build.origin + path);
      const frame = page.locator('#tool-frame iframe');
      const hasTool = id !== 'home';
      if (hasTool) await expect(frame).toHaveAttribute('data-status', 'idle');
      for (const width of [320, 344, 390, 480, 640, 767, 768, 900, 1024, 1151, 1152, 1280, 1600]) {
        await page.setViewportSize({ width, height: 800 });
        await test.step(`at ${String(width)} px`, async () => {
          checkLayout(await measure(page), build, expectedOn(build, id, screenAt(width)));
        });
      }
      if (!hasTool) return;
      // A tool with many files in it is tall, and the ads keep away from all of it.
      await frame.evaluate((element) => {
        element.style.height = '1500px';
      });
      checkLayout(await measure(page), build, expectedOn(build, id, 'desktop'));
    });
  }
}

const [everySlot] = builds;
for (const { path, id, locale } of [...homePages, ...toolPages]) {
  for (const [screen, width, height] of viewports) {
    test(`${path} reserves, labels and holds its ads on ${screen}`, async ({
      page,
      browserName,
    }) => {
      if (everySlot === undefined) throw new Error('There is no build with ads');
      await page.setViewportSize({ width, height });
      await page.goto(everySlot.origin + path);
      const hasTool = id !== 'home';
      if (hasTool) {
        const frame = page.frameLocator('#tool-frame iframe');
        await expect(frame.locator('input[type=file]').first()).toBeAttached();
        await expect(page.locator('#tool-frame iframe')).toHaveAttribute('data-status', 'idle');
      }
      const expected = expectedOn(everySlot, id, screen);
      if (screen === 'mobile') expect(expected.length).toBeLessThanOrEqual(3);
      const before = await measure(page);
      checkLayout(before, everySlot, expected);

      for (const { name } of expected) {
        const slot = page.locator(`aside[data-ad-slot=${name}]`);
        await expect(slot.getByText(createTranslator(locale)('ad.label'))).toBeVisible();
        // Neither the slot nor anything around it may follow the reader or lie on top.
        const positions = await slot.evaluate((node) => {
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
          creative.height = '700';
          creative.srcdoc = '<body style="background: orange">Test';
          space.append(creative);
        }
        return now;
      });
      await page.waitForTimeout(300);
      expect(await measure(page)).toEqual(before);

      if (browserName === 'chromium') {
        // Scrolls to the slots, since only shifts on the screen count.
        for (const { name } of expected) {
          await page.locator(`aside[data-ad-slot=${name}]`).scrollIntoViewIfNeeded();
        }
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
    await expect(page.locator('[data-ad-slot], [data-ad-column]')).toHaveCount(0);
    await expect(page.getByText(createTranslator(locale)('ad.label'), { exact: true })).toHaveCount(
      0,
    );
    // No room is kept for them either, below or beside what the page shows.
    const { blocks } = await measure(page);
    const [first, ...rest] = blocks.toSorted((a, b) => a.y - b.y);
    let bottom = (first?.y ?? 0) + (first?.height ?? 0);
    for (const block of rest) {
      expect(block.y - bottom).toBeLessThan(120);
      bottom = Math.max(bottom, block.y + block.height);
    }
    const sides = await page.locator('main > .page > *, main > .rest > *').evaluateAll((all) =>
      all
        .filter((element) => element.checkVisibility())
        .map((element) => {
          const { left, right } = element.getBoundingClientRect();
          return Math.round(left - (document.documentElement.clientWidth - right));
        }),
    );
    expect(sides.filter((difference) => Math.abs(difference) > 1)).toEqual([]);
  });
}
