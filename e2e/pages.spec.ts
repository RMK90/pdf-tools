import { expect, test } from '@playwright/test';
import { locales } from '@pdf-tools/i18n';
import { absolute, config, pages, siteLocales } from './site.ts';

const kindOf = ({ guide, tool, id }: (typeof pages)[number]) => {
  if (guide !== undefined) return 'Article';
  return tool !== undefined || id === 'home' ? 'WebApplication' : 'WebPage';
};

/** Width and height in the header of a PNG file. */
const sizeOf = (png: Buffer) => [png.readUInt32BE(16), png.readUInt32BE(20)];

for (const page of pages) {
  test(`${page.path} has the right language, links and metadata @once`, async ({
    page: browser,
  }) => {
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

    const fallback = pages.find(
      (other) => other.id === page.id && other.locale === config.defaultLocale,
    )?.path;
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
      // A page for one language alone has no other to offer.
      ...(fallback && { 'x-default': absolute(fallback) }),
    });

    // The menu of languages leads to the same page in each of the others, or to its home page.
    const others = siteLocales.filter((locale) => locale !== page.locale);
    for (const locale of others) {
      await expect(browser.locator(`header nav a[hreflang=${locale}]`).last()).toHaveAttribute(
        'href',
        encodeURI(page.alternates[locale] ?? `/${locale}/`),
      );
    }

    const jsonLd = await browser.locator('script[type="application/ld+json"]').textContent();
    const parsed = JSON.parse(jsonLd ?? '') as { '@graph': { '@type': string; url?: string }[] };
    expect(parsed['@graph'][0]).toMatchObject({
      '@type': kindOf(page),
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
}

test('every page has the icons and a picture for sharing, and those exist', async ({ request }) => {
  const addresses = [
    ...pages.map(({ path, locale }) => ({ path, locale })),
    ...config.locales.map((locale) => ({ path: `/${locale}/no-such-page/`, locale })),
  ];
  const linked = new Map<string, string>();
  for (const { path, locale } of addresses) {
    const html = await (await request.get(encodeURI(path))).text();
    /** The value of an attribute of the one tag that holds the given text. */
    const only = (marker: string, attribute: string) => {
      const tags = [...html.matchAll(/<(?:link|meta)\s[^>]*>/g)].filter(([tag]) =>
        tag.includes(marker),
      );
      expect(tags.length, `${path}: ${marker}`).toBe(1);
      return new RegExp(`\\s${attribute}="([^"]*)"`).exec(tags[0]?.[0] ?? '')?.[1] ?? '';
    };
    linked.set(only('image/svg+xml', 'href'), 'svg');
    linked.set(only('sizes="32x32"', 'href'), '32,32');
    linked.set(only('rel="apple-touch-icon"', 'href'), '180,180');
    expect(only('rel="manifest"', 'href'), path).toBe(`/${locale}/manifest.webmanifest`);
    expect(only('name="theme-color"', 'content')).toMatch(/^#[0-9a-f]{6}$/);
    const picture = only('property="og:image"', 'content');
    expect(picture, path).toBe(absolute(`/share-${locale}.png`));
    linked.set(new URL(picture).pathname, '1200,630');
    expect(only('property="og:image:width"', 'content')).toBe('1200');
    expect(only('property="og:image:height"', 'content')).toBe('630');
    expect(only('property="og:image:alt"', 'content')).not.toBe('');
    expect(only('name="twitter:card"', 'content')).toBe('summary_large_image');
  }
  expect(linked.size).toBe(3 + config.locales.length);
  for (const [address, size] of linked) {
    const response = await request.get(address);
    expect(response.status(), address).toBe(200);
    const type = size === 'svg' ? 'image/svg+xml' : 'image/png';
    expect(response.headers()['content-type'], address).toContain(type);
    if (size !== 'svg') expect(sizeOf(await response.body()).join(), address).toBe(size);
  }
});
