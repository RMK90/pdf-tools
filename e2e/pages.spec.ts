import { expect, test } from '@playwright/test';
import { locales } from '@pdf-tools/i18n';
import { absolute, config, pages } from './site.ts';

for (const page of pages) {
  test(`${page.path} has the right language, links and metadata`, async ({ page: browser }) => {
    const response = await browser.goto(page.path);
    expect(response?.status()).toBe(200);

    const html = browser.locator('html');
    await expect(html).toHaveAttribute('lang', page.locale);
    await expect(html).toHaveAttribute('dir', locales[page.locale].dir);
    await expect(browser.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(browser).toHaveTitle(new RegExp(`.+ \\| ${config.SITE_NAME}$`));

    const canonical = browser.locator('link[rel=canonical]');
    await expect(canonical).toHaveAttribute('href', absolute(page.path));
    await expect(browser.locator('meta[property="og:url"]')).toHaveAttribute(
      'content',
      absolute(page.path),
    );
    await expect(browser.locator('meta[name=robots][content=noindex]')).toHaveCount(
      page.indexable ? 0 : 1,
    );

    // Every locale of a page lists the same alternates, so the links are reciprocal.
    const alternates = await browser
      .locator('link[rel=alternate][hreflang]')
      .evaluateAll((links) =>
        links.map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')]),
      );
    expect(Object.fromEntries(alternates)).toEqual({
      ...Object.fromEntries(
        Object.entries(page.alternates).map(([locale, path]) => [locale, absolute(path)]),
      ),
      'x-default': absolute(
        pages.find((other) => other.id === page.id && other.locale === config.defaultLocale)
          ?.path ?? '',
      ),
    });

    const jsonLd = await browser.locator('script[type="application/ld+json"]').textContent();
    const parsed = JSON.parse(jsonLd ?? '') as { '@graph': { '@type': string; url?: string }[] };
    expect(parsed['@graph'][0]).toMatchObject({
      '@type': page.legal === undefined ? 'WebApplication' : 'WebPage',
      url: absolute(page.path),
    });
    const isToolPage = page.tool !== undefined && page.variant === undefined;
    if (isToolPage) {
      expect(parsed['@graph'].map((node) => node['@type'])).toEqual([
        'WebApplication',
        'HowTo',
        'FAQPage',
      ]);
    }
    if (page.tool) {
      const frame = browser.locator('#tool-frame iframe');
      // The frame document of a tool page is at the same path on the tool origin.
      await expect(frame).toHaveAttribute('src', new URL(page.path, config.origins.tool).href);
      await expect(frame).toHaveAttribute(
        'sandbox',
        'allow-scripts allow-same-origin allow-downloads',
      );
      await expect(frame).not.toHaveAttribute('allow', /./);
    }
  });

  test(`${page.path} switches to the same page in other languages`, async ({ page: browser }) => {
    for (const [locale, path] of Object.entries(page.alternates)) {
      if (locale === page.locale) continue;
      await browser.goto(page.path);
      await browser.locator(`header nav a[hreflang=${locale}]`).click();
      await expect(browser).toHaveURL(new URL(path, browser.url()).href);
      await expect(browser.locator('html')).toHaveAttribute('lang', locale);
    }
  });
}
