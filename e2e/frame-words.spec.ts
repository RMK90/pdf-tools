import { expect, test } from '@playwright/test';
import { manifest, openTool, toolOrigin } from './frame.ts';
import { pages, siteLocales } from './site.ts';

const wordsOf = (locale: string) =>
  manifest.filter((path) => new RegExp(`^/assets/${locale}-[\\w-]+\\.js$`).test(path));

for (const locale of siteLocales) {
  test(`the tool loads the words of its own language only (${locale})`, async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (request) => asked.push(request.url()));
    const path = pages.find((one) => one.locale === locale && one.id === 'merge')?.path;
    await openTool(page, path);

    const words = siteLocales.map((one) => ({ one, files: wordsOf(one) }));
    expect(words.filter(({ files }) => files.length !== 1)).toEqual([]);
    for (const { one, files } of words) {
      const times = asked.filter((url) => url === toolOrigin + (files[0] ?? '')).length;
      expect(times, one).toBe(one === locale ? 1 : 0);
    }
  });
}
