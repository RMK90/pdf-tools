import { existsSync, globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { productionOrigins } from '../playwright.config.ts';
import { diagnosticsText } from '../apps/tool-frame/src/diagnostics/text.ts';
import { chooseFiles, mergePages, openTool, pdfFile, toolOrigin, toolPages } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { press } from './pages-ui.ts';

/** The panel of measurements for testing on real phones: ?perf=1, never in production. */

for (const { path: toolPath, locale } of mergePages) {
  test(`${toolPath}?perf=1 shows measurements in the frame, and sends nothing @cross`, async ({
    page,
  }) => {
    const text = diagnosticsText[locale];
    let frame = page.mainFrame();
    const values = () => frame.locator('.diagnostics dd');
    await expectNoNetwork(page, {
      async load() {
        frame = await openTool(page, `${toolPath}?perf=1`);
        await expect(frame.getByRole('region', { name: text.title })).toBeVisible();
        await chooseFiles(frame, [pdfFile('a.pdf', 2), pdfFile('b.pdf', 2)]);
      },
      async operate() {
        await press(frame.locator('[data-action=start]'));
        await expect(frame.locator('a[download]')).toBeVisible();
        // Everything but the memory of the device, which only Chromium tells, now has a value.
        await expect(values().filter({ hasText: /\d/ })).not.toHaveCount(0);
        for (const name of [text.open, text.firstThumbnail, text.work, text.memory]) {
          await expect(frame.locator('dt', { hasText: name }).locator('+ dd')).toHaveText(/\d/);
        }
      },
    });
    await expect(page.locator('body')).not.toContainText(text.title);
  });
}

test('without ?perf=1 there is no panel', async ({ page }) => {
  const frame = await openTool(page);
  await expect(frame.locator('.diagnostics')).toHaveCount(0);
});

/** Files of the production build, which has addresses that do not exist. */
const production = {
  [productionOrigins.shell]: path.resolve('apps/web/dist-production'),
  [productionOrigins.tool]: path.resolve('apps/tool-frame/dist-production'),
};

test('a production build has no panel, even with ?perf=1', async ({ page }) => {
  for (const [origin, folder] of Object.entries(production)) {
    await page.context().route(`${origin}/**`, async (route) => {
      const { pathname } = new URL(route.request().url());
      const file = path.join(folder, decodeURIComponent(pathname).replace(/\/$/, '/index.html'));
      if (existsSync(file)) await route.fulfill({ path: file });
      else await route.fulfill({ status: 404 });
    });
  }
  await page.goto(`${productionOrigins.shell}${mergePages[0]?.path ?? ''}?perf=1`);
  const frame = page.frameLocator('#tool-frame iframe');
  await expect(frame.locator('input[type=file]')).toBeAttached();
  await expect(page.locator('#tool-frame iframe')).toHaveAttribute('data-status', 'idle');
  await expect(frame.locator('.diagnostics')).toHaveCount(0);

  const folder = production[productionOrigins.tool] ?? '';
  const scripts = globSync('assets/*.{js,css}', { cwd: folder });
  expect(scripts.length).toBeGreaterThan(1);
  for (const file of scripts) {
    const content = readFileSync(path.join(folder, file), 'utf8');
    expect(content, file).not.toContain('diagnostics');
    expect(content, file).not.toContain(diagnosticsText.en.title);
  }
});

test('every tool page passes the wish on', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'the same script everywhere; one browser is enough');
  for (const { path: toolPath } of toolPages) {
    await openTool(page, `${toolPath}?perf=1`);
    const frame = page.frames().find((candidate) => candidate.url().startsWith(toolOrigin));
    await expect(frame?.locator('.diagnostics') ?? page.locator('none')).toBeVisible();
  }
});
