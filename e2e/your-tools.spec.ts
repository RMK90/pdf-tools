import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createTranslator, toolContent } from '@pdf-tools/i18n';
import { chooseFiles, merge, mergePages, openTool, pdfFile } from './frame.ts';
import { config, pages } from './site.ts';

/** Favourites and recent tools on the home page, and the link to report a problem. */

for (const { path, locale } of pages.filter(({ id }) => id === 'home')) {
  const t = createTranslator(locale);
  const h1 = (id: string) => toolContent[id]?.page[locale].h1 ?? '';

  test(`${path} shows favourites and the tools used last, and forgets them`, async ({ page }) => {
    await page.goto(path);
    const yours = page.getByRole('region', { name: t('yours.label') });
    const chips = yours.getByRole('link');
    await expect(yours).toBeHidden();

    const star = page.getByRole('button', { name: t('yours.star', { tool: h1('split') }) });
    await star.click();
    await expect(star).toHaveAttribute('aria-pressed', 'true');
    await expect(chips).toHaveText([h1('split')]);

    // Only looking at a tool is not using it.
    const frame = await openTool(page, mergePages.find((one) => one.locale === locale)?.path);
    expect(await page.evaluate(() => localStorage.getItem('recent'))).toBeNull();
    await chooseFiles(frame, [pdfFile('one.pdf', 1), pdfFile('two.pdf', 1)]);
    await merge(frame);
    // The page around the tool hears of the result a moment after it is shown.
    await expect.poll(() => page.evaluate(() => localStorage.getItem('recent'))).toContain('merge');
    await page.goto(path);
    await expect(chips).toHaveText([h1('split'), h1('merge')]);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    expect(await page.context().cookies()).toEqual([]);

    await page.getByRole('button', { name: t('yours.forget') }).click();
    await expect(chips).toHaveText([h1('split')]);
    await star.press('Enter');
    await expect(yours).toBeHidden();
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });
}

for (const { path, locale } of mergePages) {
  test(`${path} leads to the address for a problem, which can be read and copied`, async ({
    page,
    browserName,
  }) => {
    await page.goto(path);
    const t = createTranslator(locale);
    const link = page.getByRole('link', { name: t('tool.report') });
    // Nothing beside the tool speaks of files that are sent.
    await expect(page.locator('[data-part=report]')).toHaveText(t('tool.report'));
    await link.click();
    await expect(page).toHaveURL(/#contact$/);
    const { contactEmail } = config.operator;
    const address = page.getByRole('link', { name: contactEmail, exact: true });
    await expect(address).toBeInViewport();
    await expect(address).toHaveAttribute('href', `mailto:${contactEmail}`);
    if (browserName !== 'chromium') return;
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: t('about.copy') }).click();
    await expect(page.getByText(t('text.copied'))).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(contactEmail);
  });
}

test('a slow connection shows that the tool is loading, then the tool', async ({ page }) => {
  let arrive = () => {};
  const held = new Promise<void>((resolve) => {
    arrive = resolve;
  });
  await page.route(/\.wasm$/, async (route) => {
    await held;
    await route.continue();
  });
  const frame = await openTool(page);
  const line = frame.getByText(createTranslator('en')('files.loading'));
  await expect(line).toBeVisible();
  arrive();
  await expect(line).toBeHidden();
});
