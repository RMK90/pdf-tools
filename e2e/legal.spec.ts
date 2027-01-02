import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import {
  createTranslator,
  hasLegalPages,
  legalContent as textsWithoutAds,
  legalContentWithAds,
  locales,
  type LegalId,
  type Locale,
} from '@pdf-tools/i18n';
import { chooseFiles, download, merge, openTool, pdfFile } from './frame.ts';
import { config, legalPath, nameOfGroup, pages } from './site.ts';
import { expectValuesInPlace } from './values.ts';

const legalContent = config.flags.ads ? legalContentWithAds : textsWithoutAds;
const legal = pages.filter((page) => page.legal !== undefined);
const homes = pages.filter(({ id }) => id === 'home');
/** The privacy page and the terms are in English where the language has none of its own. */
const textOf = (id: LegalId, locale: Locale) =>
  id === 'about'
    ? legalContent.about[locale]
    : legalContent[id][hasLegalPages(locale) ? locale : 'en'];

for (const { path: address, locale, legal: id } of legal) {
  test(`${address} shows its whole text, with every value filled in`, async ({ page }) => {
    await page.goto(address);
    const text = textOf(id ?? 'privacy', locale);
    await expect(page.locator('h2')).toHaveText(text.sections.map(({ heading }) => heading));
    const updated = id === 'terms' ? config.legal.termsUpdated : config.legal.privacyUpdated;
    if (id === 'about') await expect(page.locator('time')).toHaveCount(0);
    else await expect(page.locator('time')).toHaveAttribute('datetime', updated);
    const main = page.locator('main');
    await expect(main).toContainText(config.operator.name);
    // No value left open, and no space before a comma or full stop.
    expect(await main.innerText()).not.toMatch(/[{}]| [,.،]/);
    await expect(main.locator(`a[href="mailto:${config.operator.contactEmail}"]`)).toHaveCount(1);
    await expect(main.locator('a[href*="/tree/"]')).toHaveAttribute(
      'href',
      (await page.locator('footer a').first().getAttribute('href')) ?? 'missing',
    );
  });
}

for (const { path: address } of legal.filter(({ locale }) => locale === 'ar')) {
  test(`${address} keeps what is around a filled-in value on its side`, async ({ page }) => {
    await page.goto(address);
    const { name, contactEmail } = config.operator;
    await expectValuesInPlace(page, [name, contactEmail]);
  });
}

for (const { path: address, locale } of homes) {
  test(`${address} leads to the pages about the site, and says when they are in English`, async ({
    page,
  }) => {
    const t = createTranslator(locale);
    await page.goto(address);
    await expect(page.getByText(t('footer.legalLanguage'))).toHaveCount(
      hasLegalPages(locale) ? 0 : 1,
    );
    for (const id of ['about', 'privacy', 'terms'] as const) {
      await page.goto(address);
      const link = page.locator('footer').getByRole('link', { name: t(`footer.${id}`) });
      await expect(link).toHaveAttribute('href', legalPath(id, locale));
      await link.click();
      await expect(page.locator('h1')).toHaveText(textOf(id, locale).h1);
    }
  });
}

test('what the privacy page says about storage is true after a file was processed', async ({
  page,
  context,
}) => {
  const frame = await openTool(page);
  await chooseFiles(frame, [pdfFile('one.pdf', 1), pdfFile('two.pdf', 2)]);
  await merge(frame);
  await download(page, frame);
  // With ads, Google may keep something for the pages, as the privacy page says. Never for the tool.
  if (!config.flags.ads) expect(await context.cookies()).toEqual([]);
  for (const place of config.flags.ads ? [frame] : [page.mainFrame(), frame]) {
    const kept = await place.evaluate(async () => ({
      local: Object.entries(localStorage),
      session: sessionStorage.length,
      caches: (await caches.keys()).length,
      databases: (await indexedDB.databases()).length,
      workers: (await navigator.serviceWorker.getRegistrations()).length,
    }));
    // The page around the tool keeps which tool it was, for the home page. The tool keeps nothing.
    const local = place === frame ? [] : [['recent', '["merge"]']];
    expect(kept).toEqual({ local, session: 0, caches: 0, databases: 0, workers: 0 });
  }
});

const missing: readonly (readonly [string, Locale])[] = [
  ['/en/no-such-page/', 'en'],
  ['/en/merge-pdf/no-such-page', 'en'],
  ['/ar/no-such-page/', 'ar'],
  ['/ar/لا-توجد/', 'ar'],
  ['/no-such-page', 'en'],
];
for (const [address, locale] of missing) {
  test(`${address} answers 404 with a page in its language @policy @cross`, async ({ page }) => {
    const t = createTranslator(locale);
    const response = await page.goto(encodeURI(address));
    expect(response?.status()).toBe(404);
    // Asked for without the browser: security software may rewrite what a browser gets.
    const answer = await page.request.get(encodeURI(address));
    expect(answer.status()).toBe(404);
    const home = await page.request.get(`/${locale}/`);
    for (const name of ['content-security-policy', 'x-content-type-options']) {
      expect(answer.headers()[name]).toBe(home.headers()[name]);
    }
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('html')).toHaveAttribute('dir', locales[locale].dir);
    await expect(page.locator('h1')).toHaveText(t('notFound.title'));
    // It stands for no address, so it names none and stays out of search results.
    await expect(
      page.locator('link[rel=canonical], link[hreflang], [property="og:url"]'),
    ).toHaveCount(0);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);

    const group = page.getByRole('link', { name: nameOfGroup(locale, 'sign'), exact: true });
    await group.click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/#group-sign$`));
    await expect(page.locator('#group-sign')).toBeInViewport();
    await page.goto(encodeURI(address));
    await page.getByRole('link', { name: t('notFound.home') }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/$`));
  });
}

test('the tool origin answers an unknown address with a plain 404', async ({ request }) => {
  const response = await request.get(`${config.origins.tool}/en/no-such-page/`);
  expect(response.status()).toBe(404);
  expect(await response.text()).toBe('');
});
