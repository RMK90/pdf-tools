import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, type Page } from '@playwright/test';

/**
 * Takes pictures of the page of the parts, one for each of its sections and one for each thing that opens: on a phone
 * and on a wide window, from the left and from the right, light and dark. It needs "pnpm build" first.
 *
 *   node scripts/design/parts.ts --out=<folder> [--only=Together,Fields] [--wide=1440]
 */
const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'parts' },
    only: { type: 'string' },
    wide: { type: 'string', default: '1440' },
  },
});
const port = String(4503 + Number(process.env.E2E_PORTS ?? 0));
const server = spawn(process.execPath, ['scripts/static-server/serve.ts', 'apps/web/dist', port]);
const address = `http://localhost:${port}/en/parts/`;
// At scale 2 Chromium lays out frames of other origins half as wide without this.
const browser = await chromium.launch({ args: ['--disable-site-isolation-trials'] });

async function ready(page: Page): Promise<void> {
  for (let tries = 0; ; tries++) {
    try {
      await page.goto(address, { waitUntil: 'networkidle' });
      return;
    } catch (problem) {
      if (tries === 20) throw problem;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
}

try {
  mkdirSync(values.out, { recursive: true });
  const only = values.only?.split(',');
  const looks = (['light', 'dark'] as const).flatMap((colorScheme) =>
    (['ltr', 'rtl'] as const).flatMap((dir) =>
      [390, Number(values.wide)].map((width) => ({ colorScheme, dir, width })),
    ),
  );
  for (const { colorScheme, dir, width } of looks) {
    const isPhone = width === 390;
    const page = await browser.newPage({
      colorScheme,
      viewport: { width, height: isPhone ? 844 : 900 },
      deviceScaleFactor: isPhone ? 2 : 1,
      hasTouch: isPhone,
      isMobile: isPhone,
    });
    await page.route(/^https:/, (route) => route.abort());
    await ready(page);
    if (dir === 'rtl') await page.getByRole('radio', { name: 'Arabic' }).check({ force: true });
    const end = `${isPhone ? 'phone' : 'wide'}-${dir}-${colorScheme}.png`;
    for (const section of await page.locator('[data-section]').all()) {
      const name = (await section.getAttribute('data-section')) ?? '';
      if (only !== undefined && !only.includes(name)) continue;
      const file = name.toLowerCase().replaceAll(' ', '-');
      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await section.screenshot({ path: path.join(values.out, `${file}-${end}`) });
      if (name !== 'What opens') continue;
      for (const what of ['sheet', 'drop', 'question', 'point']) {
        const button = page.locator(`[data-open=${what}]`);
        if (what === 'point') await button.click({ button: 'right' });
        else await button.click();
        await page.waitForTimeout(350);
        await page.screenshot({ path: path.join(values.out, `open-${what}-${end}`) });
        await page.keyboard.press('Escape');
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
