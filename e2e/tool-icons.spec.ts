import { expect, test, type Locator } from '@playwright/test';
import { createTranslator, homeWords, locales, toolContent } from '@pdf-tools/i18n';
import { iconOf, pageIcons, toolIcons, tools, type Page as SitePage } from '@pdf-tools/tools';
import { likenessOf } from '../scripts/design/icon-likeness.ts';
import { chooseFiles, merge, mergePages, openTool, pdfFile, toolPages } from './frame.ts';
import { isNewHome, pages, toolLocales } from './site.ts';

/** The icon of each tool: where it stands, which way it points, and that no two are alike. */

/** The icon of a page in a list. On the new site a page that stands there by itself has its own. */
const entryIcon = ({ tool, variant }: Pick<SitePage, 'tool' | 'variant'>): string =>
  isNewHome && variant !== undefined && variant.id in pageIcons ? variant.id : (tool?.id ?? '');

/** Drawn and in the right direction, and nothing that is read out. */
async function expectIcon(icon: Locator, id: string, locale: keyof typeof locales): Promise<void> {
  await expect(icon, id).toHaveAttribute('aria-hidden', 'true');
  const { ink, scale } = await icon.evaluate((svg: SVGSVGElement) => ({
    ink: svg.getBBox().width,
    scale: getComputedStyle(svg).scale,
  }));
  expect(ink, id).toBeGreaterThan(5);
  const isTurned = iconOf(id).turns === true && locales[locale].dir === 'rtl';
  expect(scale, id).toBe(isTurned ? '-1 1' : 'none');
}

for (const { path, locale } of pages.filter((page) => page.id === 'home')) {
  const t = createTranslator(locale);

  test(`${path} starts every row with the icon of its tool`, async ({ page, request }) => {
    await page.goto(path);
    const rows = page.locator('[data-tool-card]');
    const ids = await rows.evaluateAll((all) =>
      all.map((row) => (row as HTMLElement).dataset.toolCard ?? ''),
    );
    expect(ids.length).toBeGreaterThan(30);
    for (const [at, id] of ids.entries()) {
      const own = pages.find((one) => one.id === id && one.locale === locale);
      const name = entryIcon(own ?? {});
      const icon = rows.nth(at).locator('svg').first();
      await expectIcon(icon, name, locale);
      // A page without an icon of its own points to the one in the row of its tool.
      const isDrawn = own?.variant === undefined || name === own.variant.id;
      const shape = isDrawn ? icon.locator('path').first() : icon.locator('use');
      if (isDrawn) await expect(shape).toHaveAttribute('d', iconOf(name).path);
      else await expect(shape).toHaveAttribute('href', `#icon-${name}`);
    }
    // Everything else on the page shows the drawing of the row, so none is sent twice.
    const html = await (await request.get(path)).text();
    for (const { id } of tools) {
      const times = html.split(`d="${iconOf(id).path}"`).length - 1;
      expect(times, id).toBe(ids.includes(id) ? 1 : 0);
    }
    for (const [id, { path: shape }] of Object.entries(pageIcons))
      expect(html.split(`d="${shape}"`).length - 1, id).toBe(isNewHome ? 1 : 0);
  });

  test(`${path} shows the portrait for ID photos in the search and with the favourites`, async ({
    page,
  }) => {
    test.skip(!isNewHome, 'The public site keeps its home page');
    await page.addInitScript(() => {
      localStorage.setItem('favourites', JSON.stringify(['crop-image/id-photo', 'crop-image']));
    });
    await page.goto(path);
    const chips = page.locator('[data-your-tools] li svg');
    await expect(chips).toHaveCount(2);
    for (const [at, id] of ['id-photo', 'crop-image'].entries()) {
      await expectIcon(chips.nth(at), id, locale);
      await expect(chips.nth(at).locator('use')).toHaveAttribute('href', `#icon-${id}`);
    }
    await page.getByRole('combobox', { name: t('search.label') }).fill(homeWords[locale].idPhoto);
    const found = page.locator('[data-find] [role=option][data-variant=id-photo] svg');
    await expectIcon(found, 'id-photo', locale);
    await expect(found.locator('use')).toHaveAttribute('href', '#icon-id-photo');
  });

  test(`${path} shows icons in the search and with the tools used last`, async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('favourites', JSON.stringify(['merge', 'redact']));
    });
    await page.goto(path);
    const chips = page.locator('[data-your-tools] li');
    await expect(chips).toHaveCount(2);
    await expectIcon(chips.nth(0).locator('svg'), 'merge', locale);
    await expectIcon(chips.nth(1).locator('svg'), 'redact', locale);
    const role = isNewHome ? 'combobox' : 'searchbox';
    await page.getByRole(role, { name: t('search.label') }).fill('100 KB');
    const [place, of] = isNewHome
      ? ['[data-find] [role=option]', 'data-tool']
      : ['[data-exact-need]:visible', 'data-of'];
    const found = page.locator(place);
    await expect(found.first()).toBeVisible();
    for (const chip of await found.all())
      await expectIcon(chip.locator('svg'), (await chip.getAttribute(of)) ?? '', locale);
  });
}

for (const locale of toolLocales) {
  const own = toolPages.filter((page) => page.locale === locale);

  test(`every tool page in ${locale} has its icon in its head, and those of the tools it names`, async ({
    page,
    request,
  }) => {
    /** The drawing that must stand in a piece of the page, turned round or not. */
    const expectDrawing = (html: string, id: string, where: string) => {
      const { path, turns = false } = iconOf(id);
      expect(html, `${id} in ${where}`).toContain(`d="${path}"`);
      expect(html.includes('along-the-line'), `${id} in ${where}`).toBe(turns);
    };
    for (const { path, id, tool } of own) {
      const html = await (await request.get(encodeURI(path))).text();
      const head = /<section[^>]*data-part="top"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
      expect(head, path).toContain(`data-group="${tool?.group ?? ''}"`);
      expectDrawing(/<svg[\s\S]*?<\/svg>/.exec(head)?.[0] ?? '', id, path);
      const lists = /<section data-(?:more|related)[\s\S]*?<\/section>/g;
      for (const [list] of html.matchAll(lists)) {
        for (const [item] of list.matchAll(/<li[\s\S]*?<\/li>/g)) {
          const href = /href="([^"]*)"/.exec(item)?.[1];
          const other = pages.find((one) => encodeURI(one.path) === href);
          const of =
            other?.tool ??
            tools.find(({ variants = [] }) => variants.some((one) => one === other?.tablesOf));
          expectDrawing(item, entryIcon({ tool: of, variant: other?.variant }), path);
        }
      }
    }
    // As the browser draws them: one that turns round, one with a letter.
    for (const { path, id } of own.filter((one) => ['merge', 'ocr'].includes(one.id))) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await expectIcon(page.locator('[data-part=top] svg').first(), id, locale);
    }
  });
}

for (const { path, locale } of mergePages) {
  test(`${path} shows the icons of the tools that can follow @cross`, async ({ page }) => {
    const frame = await openTool(page, path);
    await chooseFiles(frame, [pdfFile('one.pdf', 1), pdfFile('two.pdf', 1)]);
    await merge(frame);
    const next = tools.find(({ id }) => id === 'merge')?.next ?? [];
    for (const id of next) {
      const button = frame.locator(`[data-next=${id}]`);
      await expect(button).toHaveAccessibleName(toolContent[id]?.name[locale] ?? '');
      await expect(button.locator('path').first()).toHaveAttribute('d', iconOf(id).path);
      await expectIcon(button.locator('svg'), id, locale);
    }
  });
}

for (const locale of toolLocales) {
  test(`/${locale}/tool-icons/ shows all icons, and nothing leads there`, async ({
    page,
    request,
  }) => {
    await page.goto(`/${locale}/tool-icons/`);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
    const rows = page.locator('[data-icon]');
    await expect(rows).toHaveCount(tools.length + Object.keys(pageIcons).length);
    for (const row of await rows.all()) {
      const id = (await row.getAttribute('data-icon')) ?? '';
      // Three sizes, light and dark, in both directions.
      await expect(row.locator('svg')).toHaveCount(12);
      await expectIcon(row.locator('[dir=ltr] svg').first(), id, 'en');
      await expectIcon(row.locator('[dir=rtl] svg').first(), id, 'ar');
    }
    const sitemap = await request.get('/sitemap.xml');
    expect(await sitemap.text()).not.toContain('tool-icons');
  });
}

test('no two icons are alike at 20 px', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'The limit is for the pixels of one engine');
  await page.goto('about:blank');
  const [nearest] = await likenessOf(page, { ...toolIcons, ...pageIcons });
  expect(nearest?.alike, nearest?.pair.join(' and ')).toBeLessThan(0.8);
});
