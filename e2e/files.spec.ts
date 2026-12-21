import { globSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { absolute, pages } from './site.ts';

test('the sitemap lists every indexable page and nothing else', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  const listed = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  const indexable = pages.filter((page) => page.indexable).map((page) => absolute(page.path));
  expect(listed).toEqual(indexable);
  expect(xml).not.toContain('example-tool');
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

// Runs on Windows locally and on Linux in CI, against the same expected names.
test('the build writes exactly the expected files, with NFC names', () => {
  const dist = path.join(import.meta.dirname, '../apps/web/dist');
  const files = globSync('**/*.html', { cwd: dist }).map((file) => file.replaceAll('\\', '/'));
  const expected = ['index.html', ...pages.map((page) => `${page.path.slice(1)}index.html`)];
  expect(files.sort()).toEqual(expected.sort());
  expect(files).toContain('ar/أداة-تجريبية/بإعداد-جاهز/index.html'.normalize('NFC'));
});
