import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import {
  createTranslator,
  legalContent as textsWithoutAds,
  legalContentWithAds,
  locales,
  type Locale,
} from '@pdf-tools/i18n';
import { chooseFiles, download, merge, openTool, pdfFile } from './frame.ts';
import { config, pages } from './site.ts';

const legalContent = config.flags.ads ? legalContentWithAds : textsWithoutAds;
const legal = pages.filter((page) => page.legal !== undefined);
const homes = pages.filter(({ id }) => id === 'home');
const pathOf = (id: string, locale: Locale) =>
  encodeURI(pages.find((page) => page.id === id && page.locale === locale)?.path ?? 'missing');

for (const { path: address, locale, legal: id } of legal) {
  test(`${address} shows its whole text, with every value filled in`, async ({ page }) => {
    await page.goto(address);
    const text = legalContent[id ?? 'privacy'][locale];
    await expect(page.locator('h2')).toHaveText(text.sections.map(({ heading }) => heading));
    const updated = id === 'terms' ? config.legal.termsUpdated : config.legal.privacyUpdated;
    await expect(page.locator('time')).toHaveAttribute('datetime', updated);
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
    // Every sentence on one line: a line break would part a value from what is around it.
    await page.addStyleTag({ content: 'main :is(p, li) { white-space: nowrap }' });
    // Where the last sign before each value, the value and the first sign after it are drawn.
    const placed = await page.locator('main :is(p, li) > :is(bdi, a)').evaluateAll((values) => {
      const box = (node: Node, at: number) => {
        const range = document.createRange();
        range.setStart(node, at);
        range.setEnd(node, at + 1);
        return range.getBoundingClientRect();
      };
      const middle = ({ left, right }: DOMRect) => (left + right) / 2;
      return values.map((value) => {
        const inside = value.firstChild;
        const [before, after] = [value.previousSibling, value.nextSibling];
        if (!(inside instanceof Text) || !(before instanceof Text) || !(after instanceof Text))
          throw new Error(`"${value.textContent}" does not stand in a sentence`);
        const text = value.textContent;
        const latin = /^[\x20-\x7e]+$/.test(text);
        const first = box(inside, 0);
        const last = box(inside, text.length - 1);
        const previous = box(before, before.data.trimEnd().length - 1);
        const next = box(after, after.data.length - after.data.trimStart().length);
        return {
          text,
          inside: latin ? middle(first) < middle(last) : middle(first) > middle(last),
          before: Math.min(middle(previous) - middle(first), middle(previous) - middle(last)) > 0,
          after: Math.max(middle(next) - middle(first), middle(next) - middle(last)) < 0,
        };
      });
    });
    const { name, contactEmail } = config.operator;
    for (const value of [name, contactEmail]) {
      const same = placed.filter(({ text }) => text === value);
      expect(same.length, value).toBeGreaterThan(0);
      for (const { inside, before, after } of same)
        expect({ inside, before, after }, value).toEqual({
          inside: true,
          before: true,
          after: true,
        });
    }
  });
}

for (const { path: address, locale } of homes) {
  test(`${address} leads to the legal pages in its own language`, async ({ page }) => {
    const t = createTranslator(locale);
    for (const id of ['privacy', 'terms'] as const) {
      await page.goto(address);
      const link = page.locator('footer').getByRole('link', { name: t(`footer.${id}`) });
      await expect(link).toHaveAttribute('href', pathOf(id, locale));
      await link.click();
      await expect(page.locator('h1')).toHaveText(legalContent[id][locale].h1);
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
      local: localStorage.length,
      session: sessionStorage.length,
      caches: (await caches.keys()).length,
      databases: (await indexedDB.databases()).length,
      workers: (await navigator.serviceWorker.getRegistrations()).length,
    }));
    expect(kept).toEqual({ local: 0, session: 0, caches: 0, databases: 0, workers: 0 });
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
  test(`${address} answers 404 with a page in its language`, async ({ page }) => {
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

    const group = page.getByRole('link', { name: t('group.sign'), exact: true });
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
