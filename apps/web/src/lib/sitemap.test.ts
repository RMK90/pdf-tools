import type { Page } from '@pdf-tools/tools';
import { expect, test } from 'vitest';
import { buildSitemap } from './sitemap.ts';

const alternates = { en: '/en/tool/', ar: '/ar/أداة/' };
const pages: Page[] = [
  { id: 't', locale: 'en', path: '/en/tool/', alternates, indexable: true },
  { id: 't', locale: 'ar', path: '/ar/أداة/', alternates, indexable: true },
  { id: 'h', locale: 'en', path: '/en/hidden/', alternates: {}, indexable: false },
];

test('lists indexable pages with encoded URLs and an alternate per locale', () => {
  const xml = buildSitemap(pages, 'https://example.org', 'en');
  const english = 'https://example.org/en/tool/';
  const arabic = 'https://example.org/ar/%D8%A3%D8%AF%D8%A7%D8%A9/';
  const locations = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  expect(locations).toEqual([english, arabic]);
  for (const [lang, url] of [
    ['en', english],
    ['ar', arabic],
    ['x-default', english],
  ]) {
    const link = `<xhtml:link rel="alternate" hreflang="${String(lang)}" href="${String(url)}"/>`;
    expect(xml.split(link)).toHaveLength(3);
  }
  expect(xml).not.toContain('hidden');
});
