import { createTranslator, isLocale, languagesOrCount, locales } from '@pdf-tools/i18n';
import { expect, test } from '@playwright/test';
import { chooseFiles, openTool, pdfFile } from './frame.ts';
import { config, pages } from './site.ts';

interface Manifest {
  readonly [key: string]: unknown;
  readonly icons: readonly { src: string; sizes: string; type: string; purpose: string }[];
}

for (const locale of config.locales.filter(isLocale)) {
  test(`the site can be installed in ${locale}, with icons that exist`, async ({ request }) => {
    const response = await request.get(`/${locale}/manifest.webmanifest`);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/^application\/manifest\+json/);
    const { icons, ...rest } = (await response.json()) as Manifest;
    // Exact, so that nothing is added unseen: a file handler or a target for sharing would hand
    // documents to the page around the tool, which must never see one.
    expect(rest).toEqual({
      id: `/${locale}/`,
      name: config.SITE_NAME,
      short_name: config.SITE_NAME,
      description: createTranslator(locale)('home.description', {
        languages: languagesOrCount(locale, config.locales.filter(isLocale), (count) =>
          createTranslator(locale)('home.languageCount', { count }),
        ),
      }),
      lang: locale,
      dir: locales[locale].dir,
      start_url: `/${locale}/`,
      scope: '/',
      display: 'standalone',
      theme_color: expect.stringMatching(/^#[0-9a-f]{6}$/) as unknown,
      background_color: expect.stringMatching(/^#[0-9a-f]{6}$/) as unknown,
    });
    expect(icons.map(({ sizes, purpose }) => `${sizes} ${purpose}`)).toEqual([
      '192x192 any',
      '512x512 any',
      '512x512 maskable',
    ]);
    for (const { src, sizes, type } of icons) {
      const icon = await request.get(src);
      expect(icon.status(), src).toBe(200);
      expect(type).toBe('image/png');
      expect(icon.headers()['content-type'], src).toBe(type);
      const png = await icon.body();
      expect(`${String(png.readUInt32BE(16))}x${String(png.readUInt32BE(20))}`, src).toBe(sizes);
    }
  });
}

test('Chromium finds nothing that stands in the way of installing', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'only Chromium can be asked');
  const session = await page.context().newCDPSession(page);
  for (const { path } of pages.filter(({ id }) => id === 'home' || id === 'merge')) {
    await page.goto(path);
    const { errors } = await session.send('Page.getAppManifest');
    expect(errors, path).toEqual([]);
    // Tests run in a private window, where nothing can be installed. Anything else is a fault.
    const { installabilityErrors } = await session.send('Page.getInstallabilityErrors');
    const faults = installabilityErrors.map(({ errorId }) => errorId);
    expect(
      faults.filter((id) => id !== 'in-incognito'),
      path,
    ).toEqual([]);
  }
});

test('nothing is kept on the device for it: no service worker and no cache', async ({ page }) => {
  const frame = await openTool(page);
  await chooseFiles(frame, [pdfFile('one.pdf', 1)]);
  const kept = `(async () => [
    (await navigator.serviceWorker?.getRegistrations())?.length ?? 0,
    typeof caches === 'undefined' ? 0 : (await caches.keys()).length,
  ])()`;
  for (const place of [page.mainFrame(), frame]) expect(await place.evaluate(kept)).toEqual([0, 0]);
});
