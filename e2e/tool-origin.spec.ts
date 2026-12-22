import { expect, test } from '@playwright/test';
import { toolOrigin, toolPages } from './frame.ts';
import { absolute, config } from './site.ts';

// The tool origin only serves documents for the frame. Opened as a page, each one sends people to
// the shell page of the same tool and language.
for (const { path } of toolPages) {
  test(`${path} of the tool origin, opened as a page, leads to the shell page`, async ({
    page,
  }) => {
    await page.goto(new URL(path, toolOrigin).href);
    await expect(page).toHaveURL(absolute(path));
    await expect(page.locator('#tool-frame iframe')).toBeVisible();
  });
}

test('the root of the tool origin, opened as a page, leads to the shell', async ({ page }) => {
  await page.goto(`${toolOrigin}/`);
  await expect(page).toHaveURL(absolute(`/${config.defaultLocale}/`));
});
