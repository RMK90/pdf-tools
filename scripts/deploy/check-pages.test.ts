import type { Page } from '@pdf-tools/tools';
import { expect, test } from 'vitest';
import { checkPages } from './check-pages.ts';

const origin = 'https://shell.example';
const alternates = { en: '/en/sizes/', ar: '/ar/مقاسات/' };
const wanted: Page[] = (['en', 'ar'] as const).flatMap((locale) => [
  {
    id: 'home',
    locale,
    path: `/${locale}/`,
    alternates: { en: '/en/', ar: '/ar/' },
    indexable: true,
  },
  { id: 'sizes', locale, path: alternates[locale], alternates, indexable: true },
  {
    id: 'about',
    legal: 'about' as const,
    locale,
    path: `/${locale}/about/`,
    alternates: { en: '/en/about/', ar: '/ar/about/' },
    indexable: true,
  },
  ...['crop', 'resize'].map((id) => ({
    id,
    tool: { id } as Page['tool'] & object,
    locale,
    path: `/${locale}/${id}/`,
    alternates: { en: `/en/${id}/`, ar: `/ar/${id}/` },
    indexable: true,
  })),
]);

const absolute = (path: string) => new URL(path, origin).href;
/** A page as the site builds it, with links to all the others of its language. */
function html(page: Page): string {
  const url = absolute(page.path);
  const links = wanted.filter((one) => one.locale === page.locale && one !== page);
  return `<html><head><title>Sizes &amp; more | Name</title>
<meta name="description" content="What offices ask for">
<link rel="canonical" href="${url}">
${Object.entries(page.alternates)
  .map(([lang, path]) => `<link rel="alternate" hreflang="${lang}" href="${absolute(path)}">`)
  .join('')}
<link rel="alternate" hreflang="x-default" href="${absolute(page.alternates.en ?? '')}">
<meta property="og:title" content="T"><meta property="og:description" content="D">
<meta property="og:url" content="${url}"><meta property="og:image" content="${origin}/share.png">
<script type="application/ld+json">${JSON.stringify({
    '@graph': [{ '@type': page.tool || page.id === 'home' ? 'WebApplication' : 'WebPage', url }],
  })}</script></head>
<body><h1>Sizes</h1><p>Most countries ask for one size.</p>
${links.map(({ path }) => `<a href="${encodeURI(path)}#part">x</a>`).join('')}</body></html>`;
}
const fileOf = (path: string) => `${path.slice(1)}index.html`;
const build = () =>
  new Map([
    ...wanted.map((page) => [fileOf(page.path), html(page)] as const),
    ['sitemap.xml', wanted.map(({ path }) => `<loc>${absolute(path)}</loc>`).join('')] as const,
  ]);
const check = (files: ReadonlyMap<string, string>, hasSitemap = true) =>
  checkPages(files, wanted, { origin, defaultLocale: 'en', siteName: 'Name', hasSitemap });

test('accepts pages that have everything', () => {
  expect(check(build())).toEqual([]);
});

test.each([
  ['a title that is too long', /<title>.*?</, `<title>${'x'.repeat(61)} | Name<`, 'title'],
  ['no description', /<meta name="description"[^>]*>/, '', 'description'],
  ['a long description', 'What offices ask for', 'x'.repeat(156), 'description'],
  ['two main headings', '<h1>', '<h1>A</h1><h1>', 'h1'],
  ['no first paragraph', /<p>.*?<\/p>/, '', 'first paragraph'],
  [
    'the canonical address of another page',
    /rel="canonical" href="[^"]*"/,
    `rel="canonical" href="${origin}/en/"`,
    'canonical',
  ],
  ['a language that is not named', /<link rel="alternate" hreflang="ar"[^>]*>/, '', 'hreflang'],
  ['no default language', /<link rel="alternate" hreflang="x-default"[^>]*>/, '', 'hreflang'],
  ['no picture for sharing', /<meta property="og:image"[^>]*>/, '', 'og:image'],
  ['other structured data', '"WebPage"', '"Thing"', 'structured data'],
  [
    'a word that keeps search engines away',
    '</head>',
    '<meta name="robots" content="noindex"></head>',
    'noindex',
  ],
  ['no link to a tool', /\/en\/(crop|resize)\//g, '/en/', 'link to a tool'],
] as const)('refuses a page with %s', (_, from, to, problem) => {
  const files = build();
  const name = 'en/sizes/index.html';
  const before = files.get(name) ?? '';
  const changed = before.replace(from, to);
  expect(changed).not.toBe(before);
  files.set(name, changed);
  const found = check(files);
  expect(found).toHaveLength(1);
  expect(found[0]).toContain(name);
  expect(found[0]).toContain(problem);
});

test('refuses a page that the sitemap does not name, where there is one', () => {
  const files = build();
  files.set('sitemap.xml', (files.get('sitemap.xml') ?? '').replace(absolute('/en/sizes/'), ''));
  expect(check(files)).toEqual(['en/sizes/index.html is not in the sitemap']);
  expect(check(files, false)).toEqual([]);
});

test('refuses a page to which fewer than two pages of its language lead', () => {
  const files = build();
  for (const name of ['en/index.html', 'en/about/index.html', 'en/crop/index.html'])
    files.set(name, (files.get(name) ?? '').replaceAll('href="/en/sizes/#part"', ''));
  expect(check(files)).toEqual(['en/sizes/index.html has links from 1 page, expected 2']);
});

test('a guide is an article, and no other kind of page', () => {
  const guided = wanted.map((page) =>
    page.id === 'sizes' ? { ...page, guide: { id: 'g' } as Page['guide'] & object } : page,
  );
  const checkGuides = (files: ReadonlyMap<string, string>) =>
    checkPages(files, guided, { origin, defaultLocale: 'en', siteName: 'Name', hasSitemap: true });
  const files = build();
  expect(checkGuides(files)).toHaveLength(2);
  for (const path of Object.values(alternates))
    files.set(fileOf(path), (files.get(fileOf(path)) ?? '').replace('"WebPage"', '"Article"'));
  expect(checkGuides(files)).toEqual([]);
});

test('refuses a page that is missing', () => {
  const files = build();
  files.delete('en/sizes/index.html');
  expect(check(files)).toContain('en/sizes/index.html is missing');
});
