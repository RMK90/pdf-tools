import { expect, test } from '@playwright/test';
import { manifest, openTool, toolOrigin } from './frame.ts';
import { pages, siteLocales } from './site.ts';

const wordsOf = (locale: string) =>
  manifest.filter((path) => new RegExp(`^/assets/${locale}-[\\w-]+\\.js$`).test(path));

/** The words of the tools, the sizes and words for ID photos, and the words of the card on the home page. */
const pagesAndFiles = [
  { id: 'merge', files: 1 },
  { id: 'crop-image/id-photo', files: 2 },
] as const;

for (const locale of siteLocales) {
  for (const { id, files } of pagesAndFiles) {
    test(`${id} loads the words of its own language only (${locale})`, async ({ page }) => {
      const asked: string[] = [];
      page.on('request', (request) => asked.push(request.url()));
      await openTool(page, pages.find((one) => one.locale === locale && one.id === id)?.path);

      for (const one of siteLocales) {
        const own = wordsOf(one);
        expect(own, one).toHaveLength(3);
        const loaded = own.map((file) => asked.filter((url) => url === toolOrigin + file).length);
        expect(loaded.sort(), one).toEqual(
          one !== locale ? [0, 0, 0] : files === 1 ? [0, 0, 1] : [0, 1, 1],
        );
      }
    });
  }
}
