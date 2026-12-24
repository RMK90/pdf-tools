import { chromium, devices } from '@playwright/test';
import { medianBy } from './budgets.ts';
import { openLane } from './slow-server.ts';

/** The phone of "pnpm bench:mobile" at its milder setting, for which SPECS 5.3 has budgets. */
const SLOWDOWN = 4;
const RUNS = 5;
/** Nothing larger appears after this time without a load or a tap, in ms. */
const SETTLED = 1500;

/** Keeps the time of the largest thing drawn so far, and what it was. */
const WATCH = `(() => {
  if (window.parent !== window) return;
  new PerformanceObserver((list) => {
    const last = list.getEntries().at(-1);
    window.largestPaint = { time: last.startTime, element: last.element?.tagName.toLowerCase() };
  }).observe({ type: 'largest-contentful-paint', buffered: true });
})()`;

export interface Paint {
  readonly time: number;
  readonly element: string;
}

/**
 * Largest Contentful Paint of a page on a first visit, on a slow phone and slow 4G: the median of
 * five visits, each with an empty cache. Every page needs two free ports of its own.
 */
export async function largestPaint(
  path: string,
  port: number,
  build?: Parameters<typeof openLane>[2],
): Promise<Paint> {
  const lane = openLane(port, SLOWDOWN, build);
  const browser = await chromium.launch();
  try {
    lane.setSlow(true);
    const paints: Paint[] = [];
    for (let run = 0; run < RUNS; run++) {
      const context = await browser.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1 });
      // With ads, nothing is asked of Google here. Its script comes after the page is drawn.
      await context.route(/^https:/, (route) => route.fulfill({ body: '' }));
      const page = await context.newPage();
      await page.addInitScript(WATCH);
      const session = await context.newCDPSession(page);
      await session.send('Emulation.setCPUThrottlingRate', { rate: SLOWDOWN });
      await page.goto(lane.shell + encodeURI(path));
      await page.evaluate('document.fonts.ready');
      await page.waitForTimeout(SETTLED);
      paints.push(await page.evaluate<Paint>('window.largestPaint'));
      await context.close();
    }
    return medianBy(paints, ({ time }) => time);
  } finally {
    await browser.close();
    lane.close();
  }
}
