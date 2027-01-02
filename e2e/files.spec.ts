import { globSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { absolute, config, pages } from './site.ts';

test('the sitemap lists every indexable page and nothing else', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  const listed = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  const indexable = pages.filter((page) => page.indexable).map((page) => absolute(page.path));
  expect(listed).toEqual(indexable);
});

test('ads.txt names the one account that may sell ads, as plain text', async ({ request }) => {
  const response = await request.get('/ads.txt');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/plain');
  expect(await response.text()).toBe(
    'google.com, pub-8148155136735662, DIRECT, f08c47fec0942fa0\n',
  );
});

test('robots.txt points to the sitemap', async ({ request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain(
    `Sitemap: ${absolute('/sitemap.xml')}`,
  );
});

test('the font licence is published', async ({ request }) => {
  const text = await (await request.get('/licences/noto-sans-arabic.txt')).text();
  expect(text).toContain('SIL OPEN FONT LICENSE Version 1.1');
});

test('the licence of the heading font is published', async ({ request }) => {
  const text = await (await request.get('/licences/space-grotesk.txt')).text();
  expect(text).toContain('SIL OPEN FONT LICENSE Version 1.1');
});

// Runs on Windows locally and on Linux in CI, against the same expected names.
test('the build writes exactly the expected files, with NFC names', () => {
  const dist = path.join(import.meta.dirname, '../apps/web/dist');
  const files = globSync('**/*.html', { cwd: dist }).map((file) => file.replaceAll('\\', '/'));
  // The root has no page: the server redirects it (see _redirects).
  // Unknown addresses get the nearest 404.html.
  const expected = [
    ...pages.map((page) => `${page.path.slice(1)}index.html`),
    '404.html',
    ...config.locales.map((locale) => `${locale}/404.html`),
    // All icons of the tools, in both directions. The public site has none (scripts/deploy/check-build.ts).
    ...['en', 'ar'].map((locale) => `${locale}/tool-icons/index.html`),
    // The parts of the new look, likewise.
    'en/parts/index.html',
  ];
  expect(files.sort()).toEqual(expected.sort());
  expect(files).toContain('ar/دمج-ملفات-pdf/index.html'.normalize('NFC'));
});
