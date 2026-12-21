import { expect, test } from '@playwright/test';
import { loadSiteConfig } from '@pdf-tools/config';

const { SITE_NAME } = loadSiteConfig(process.env);

test('the built site serves and shows the site name', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(SITE_NAME);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(SITE_NAME);
});
