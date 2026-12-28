import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { groups } from '@pdf-tools/tools';
import { toolPages } from './frame.ts';
import { pages, siteLocales, toolLocales } from './site.ts';

/** Every kind of page: the home page, the page of photo sizes, the first tool of each group, the legal pages and the 404. */
const addresses = [
  ...pages.filter((page) => page.id === 'home' || page.legal || page.tablesOf),
  ...groups.flatMap((group) =>
    toolLocales.flatMap(
      (locale) =>
        toolPages.find((page) => page.tool?.group === group && page.locale === locale) ?? [],
    ),
  ),
]
  .map(({ path }) => path)
  .concat(siteLocales.map((locale) => `/${locale}/no-such-page/`));

for (const address of addresses) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${address} has no accessibility problems in ${colorScheme} colours`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(address);
      const tool = page.locator('#tool-frame iframe');
      // With the tool in it, since both are looked at together.
      if ((await tool.count()) > 0) {
        await expect(
          page.frameLocator('#tool-frame iframe').locator('input[type=file]').first(),
        ).toBeAttached();
      }
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
    });
  }
}
