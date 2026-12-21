import { expect, test } from '@playwright/test';
import { config, samplePages } from '../e2e/site.ts';

const own = [config.origins.shell, config.origins.tool];

/** Addresses that never leave the browser: results, chosen files, inline pictures. */
const isLocal = (url: string) => url.startsWith('blob:') || url.startsWith('data:');

for (const { path } of samplePages) {
  for (const mode of ['embedded', 'standalone'] as const) {
    test(`${mode} ${path} asks nothing of any other host`, async ({ page }) => {
      const requested: string[] = [];
      page.context().on('request', (request) => requested.push(request.url()));
      await page.goto(mode === 'embedded' ? path : config.origins.tool + path);
      await page.waitForLoadState('networkidle');
      const others = requested.filter((url) => !isLocal(url) && !own.includes(new URL(url).origin));
      expect(others).toEqual([]);
      expect(requested.length).toBeGreaterThan(1);
    });
  }
}

test('the language switcher leads to the same page in Arabic', async ({ page }) => {
  await page.goto('/en/');
  await page.locator('header nav a[hreflang=ar]').click();
  await expect(page).toHaveURL(`${config.origins.shell}/ar/`);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});
