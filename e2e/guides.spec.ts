import { expect, test } from '@playwright/test';
import { guideContent, guideWords } from '@pdf-tools/i18n';
import { pages } from './site.ts';

/** On the public site there may be none. */
const guides = pages.filter(({ guide }) => guide !== undefined);

for (const { path, locale, guide } of guides) {
  if (guide === undefined || (locale !== 'en' && locale !== 'ar')) continue;
  const text = guideContent[guide.id]?.[locale];
  if (text === undefined) throw new Error(`No text for ${path}`);

  for (const [width, height] of [
    [1280, 900],
    [390, 844],
  ] as const) {
    test(`${path} shows its whole table on the first screen at ${String(width)} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      await expect(page.locator('tbody tr')).toHaveCount(text.table.rows.length);
      for (const [name, count] of text.table.rows)
        await expect(
          page.getByRole('row').filter({ has: page.getByRole('rowheader', { name, exact: true }) }),
        ).toContainText(count);
      const box = await page.locator('table').boundingBox();
      expect((box?.y ?? height) + (box?.height ?? height)).toBeLessThanOrEqual(height);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(wide).toBeLessThanOrEqual(width);
    });
  }

  test(`${path} is reached from the footer and from its tools, and leads to them`, async ({
    page,
  }) => {
    const { name } = guideWords[locale];
    await page.goto(`/${locale}/`);
    await page.locator('footer').getByRole('link', { name, exact: true }).click();
    await expect(page.locator('h1')).toHaveText(name);
    await page.getByRole('link', { name: text.h1 }).click();
    await expect(page.locator('h1')).toHaveText(text.h1);
    await expect(page.locator('h2')).toHaveText(text.sections.map(({ heading }) => heading));
    await expect(page.locator('time')).toHaveAttribute('datetime', guide.checked);
    for (const id of guide.tools) {
      const tool = pages.find((one) => one.id === id && one.locale === locale);
      if (tool === undefined) throw new Error(`No page for ${id}`);
      const link = page.locator(`main a[href="${encodeURI(tool.path)}"]`);
      await expect(link).toHaveCount(1);
      await link.click();
      await page.locator('[data-guide] a').click();
      await expect(page.locator('h1')).toHaveText(text.h1);
    }
  });
}

test('a language without guides has no link to them', async ({ page }) => {
  await page.goto('/de/');
  await expect(page.locator('footer a[href*="guides"]')).toHaveCount(0);
});
