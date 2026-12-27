import { expect, test } from '@playwright/test';
import { manifest, openTool, toolOrigin, toolPages } from './frame.ts';

const wordsOf = (locale: string) =>
  manifest.filter((path) => new RegExp(`^/assets/${locale}-[\\w-]+\\.js$`).test(path));

for (const locale of ['en', 'ar'] as const) {
  test(`the tool loads the words of its own language only (${locale})`, async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (request) => asked.push(request.url()));
    const path = toolPages.find((one) => one.locale === locale && one.tool?.id === 'merge')?.path;
    await openTool(page, path);

    const other = locale === 'en' ? 'ar' : 'en';
    const [own = '', ...more] = wordsOf(locale);
    const [foreign = ''] = wordsOf(other);
    expect([own, foreign, ...more].filter((path) => path === '')).toEqual([]);
    expect(asked.filter((url) => url === toolOrigin + own)).toHaveLength(1);
    expect(asked).not.toContain(toolOrigin + foreign);
  });
}
