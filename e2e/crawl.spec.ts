import { expect, test } from '@playwright/test';
import { config, pages } from './site.ts';

const MOST_CLICKS = 2;

/** Addresses of links that a person can see. What a template holds appears only in a search. */
function linksIn(html: string): string[] {
  const seen = html.replace(/<template[\s\S]*?<\/template>/g, '');
  return [...seen.matchAll(/<a\s[^>]*?href="([^"#?]+)[^"]*"/g)]
    .map(([, href]) => decodeURI(href ?? ''))
    .filter((href) => href.startsWith('/'));
}

test('two clicks from its home page reach every page, and those are the pages of the sitemap', async ({
  request,
}) => {
  const reached = new Set<string>();
  for (const home of pages.filter(({ id }) => id === 'home')) {
    const own = `/${home.locale}/`;
    const known = new Set([home.path]);
    let next = [home.path];
    for (let clicks = 0; clicks <= MOST_CLICKS; clicks++) {
      const found = await Promise.all(
        next.map(async (path) => {
          const response = await request.get(encodeURI(path));
          expect(response.status(), path).toBe(200);
          return linksIn(await response.text());
        }),
      );
      // The other language is one click away on every page, but has its own home page to start from.
      next = [...new Set(found.flat())].filter((path) => path.startsWith(own) && !known.has(path));
      if (clicks < MOST_CLICKS) for (const path of next) known.add(path);
    }
    expect(next, 'pages that take a third click').toEqual([]);
    for (const path of known) reached.add(path);
  }
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, address]) =>
    decodeURI(new URL(address ?? '').pathname),
  );
  expect(listed.length).toBe(pages.filter(({ indexable }) => indexable).length);
  expect([...reached].sort()).toEqual(listed.sort());
  expect(config.locales.length).toBeGreaterThan(1);
});
