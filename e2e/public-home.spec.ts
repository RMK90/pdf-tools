import { expect, test, type Page } from '@playwright/test';
import { createTranslator, groupName, toolContent } from '@pdf-tools/i18n';
import {
  buildPages,
  groupTools,
  guides,
  publishedGuides,
  publishedTools,
  tools,
} from '@pdf-tools/tools';
import { productionOrigins } from '../playwright.config.ts';
import { sizesFromTheLeft } from '../packages/ui/src/photo-size-text.ts';
import { isInjectedLocally } from './no-network.ts';
import { answerForProduction } from './production.ts';

/**
 * The home page of the public site, in the build for production, until the one with "Open a file" takes its place
 * (docs/tools/open-file.md). That one is tested in "home.spec.ts".
 */
const pages = buildPages(
  publishedTools(tools, 'production'),
  ['en', 'ar'],
  publishedGuides(guides, 'production'),
);
const homes = pages.filter(({ id }) => id === 'home');
const addressOf = ({ path }: { readonly path: string }) =>
  productionOrigins.shell + encodeURI(path);
/** The tools that the home page lists, by group. */
const listedGroups = (locale: string) =>
  groupTools(
    pages.flatMap((page) =>
      page.locale === locale &&
      page.indexable &&
      page.tool &&
      (!page.variant || page.variant.hasCard)
        ? [{ group: page.tool.group, page }]
        : [],
    ),
  );

test.beforeEach(async ({ context }) => {
  await answerForProduction(context);
});

/** The tallest area of the list of tools that stands empty: how much it is over the tallest tool, in rows. */
const tallestGap = (page: Page) =>
  page.locator('#tools').evaluate((tools) => {
    const seen = '[data-group-panel] > div, [data-tool-card], [data-ad-slot]';
    const boxes = [...tools.querySelectorAll<HTMLElement>(seen)]
      .map((one) => one.getBoundingClientRect())
      .filter(({ height }) => height > 0)
      .toSorted((a, b) => a.top - b.top);
    const { left, width, bottom } = tools.getBoundingClientRect();
    const rows = [...tools.querySelectorAll<HTMLElement>('[data-tool-card]')]
      .map((row) => row.offsetHeight)
      .filter((height) => height > 0)
      .toSorted((a, b) => a - b);
    const gaps = [0.1, 0.4, 0.6, 0.9].flatMap((part) => {
      const x = left + part * width;
      const here = boxes.filter((box) => box.left <= x && box.right >= x);
      return here.map((box, at) => (here[at + 1]?.top ?? bottom) - box.bottom);
    });
    // The last tool of a group may stand alone, and be a tall one.
    return (Math.max(...gaps) - (rows.at(-1) ?? 0)) / (rows[Math.floor(rows.length / 2)] ?? 1);
  });

for (const home of homes) {
  test(`public ${home.path} has no tall empty area beside a group, however many tools it has`, async ({
    page,
  }) => {
    await page.goto(addressOf(home));
    const panels = page.locator('[data-group-panel]');
    for (const width of [768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await tallestGap(page), `at ${String(width)}`).toBeLessThan(1);
      for (const panel of await panels.all()) {
        const setAll = (hidden: boolean) =>
          panel.locator('[data-tool-card]').evaluateAll((rows, isHidden) => {
            for (const row of rows.slice(1)) (row as HTMLElement).hidden = isHidden;
          }, hidden);
        await setAll(true);
        const group = (await panel.getAttribute('data-group')) ?? '';
        expect(await tallestGap(page), `one tool in ${group}`).toBeLessThan(1);
        await setAll(false);
      }
    }
  });
}

for (const home of homes) {
  const t = createTranslator(home.locale);
  const groups = listedGroups(home.locale);

  test(`public ${home.path} shows every tool as a row, in groups with a heading`, async ({
    page,
  }) => {
    await page.goto(addressOf(home));
    const panels = page.locator('main [data-group-panel]');
    await expect(panels.locator('h2')).toHaveText(
      groups.map(({ group }) => groupName(home.locale, group, false)),
    );
    for (const [at, { tools }] of groups.entries()) {
      await expect(panels.nth(at)).toContainText(t('group.count', { count: tools.length }));
    }
    const expected = groups.flatMap(({ tools }) => tools.map((tool) => tool.page));
    const rows = page.locator('main [data-tool-card]');
    await expect(rows).toHaveCount(expected.length);
    for (const [index, toolPage] of expected.entries()) {
      const row = rows.nth(index);
      const content = toolContent[toolPage.tool?.id ?? ''];
      const card = content?.variants[toolPage.variant?.id ?? '']?.[home.locale];
      const name = (card ? card.h1 : content?.name[home.locale]) ?? '';
      const summary = card ? card.summary : content?.summary[home.locale];
      // One card has a line below, with a link to its page of tables.
      const link = row.getByRole('link').first();
      // Sizes on the pages of ID photos run from left to right in every language.
      const isMarked = toolPage.variant?.idPhoto !== undefined && home.locale === 'ar';
      await expect(link).toHaveAccessibleName(isMarked ? sizesFromTheLeft(name) : name);
      await expect(link).toHaveAttribute('href', encodeURI(toolPage.path));
      await expect(row.locator('p').first()).toHaveText(summary ?? '');
    }
    // A row can be chosen anywhere on it, not only on its title.
    await rows.first().scrollIntoViewIfNeeded();
    const box = await rows.first().boundingBox();
    await page.mouse.click((box?.x ?? 0) + 4, (box?.y ?? 0) + (box?.height ?? 0) - 4);
    await expect(page).toHaveURL(new RegExp(encodeURI(expected[0]?.path ?? '-')));
  });

  const words = {
    en: { size: 'compress to 200 KB', other: 'PASSWORD', none: 'zebra' },
    ar: { size: 'ضغط الى ٢٠٠ كيلوبايت', other: 'كلمه المرور', none: 'زرافة' },
  }[home.locale === 'ar' ? 'ar' : 'en'];

  test(`public ${home.path} finds tools by name, line and other words`, async ({ page }) => {
    const requests: string[] = [];
    await page.goto(addressOf(home), { waitUntil: 'networkidle' });
    page.on('request', (request) => {
      if (!isInjectedLocally(request.url())) requests.push(request.url());
    });
    const field = page.getByRole('searchbox', { name: t('search.label') });
    const status = page.getByRole('status');
    const rows = page.locator('[data-tool-card]:visible');
    const names = rows.getByRole('link');
    const name = (id: string) => toolContent[id]?.name[home.locale] ?? 'missing';
    const all = await rows.count();

    await field.fill(words.size);
    // Photos are compressed to a size too, and that tool has a page for the same one.
    await expect(names).toHaveText([name('compress-to-size'), name('resize-image')]);
    await expect(status).toHaveText(`${t('search.found', { count: 2 })} ${t('search.exact')}`);

    if (home.locale === 'ar') {
      const both = [name('compress-to-size'), name('resize-image')];
      for (const [typed, tools] of [
        ['ضغط الى 200 كيلو بايت', both],
        ['ضغط الى 10 ميجا', both.slice(0, 1)],
        ['ضغط الى 10 ميجا بايت', both.slice(0, 1)],
      ] as const) {
        await field.fill(typed);
        await expect(names).toHaveText(tools);
      }
    }

    await field.fill(words.other);
    await expect(names).toHaveText([name('protect'), name('unlock')]);
    await expect(status).toHaveText(t('search.found', { count: 2 }));

    await field.fill(words.none);
    await expect(rows).toHaveCount(0);
    await expect(status).toHaveText(t('search.none'));

    // By keyboard: Escape shows everything again, and Enter leads to the first tool found.
    await field.press('Escape');
    await expect(field).toHaveValue('');
    await expect(rows).toHaveCount(all);
    await expect(status).toBeEmpty();
    await field.fill(words.other);
    await field.press('Enter');
    await expect(names.first()).toBeFocused();
    expect(requests).toEqual([]);
    await page.keyboard.press('Enter');
    await expect(page.locator('h1')).toHaveText(toolContent.protect?.page[home.locale].h1 ?? '-');
  });

  test(`public ${home.path} offers the page for an exact need, by size, by pixels and by format`, async ({
    page,
  }) => {
    await page.goto(addressOf(home));
    const field = page.getByRole('searchbox', { name: t('search.label') });
    const offered = page.locator('[data-exact-need]:visible a');
    const status = page.getByRole('status');
    const h1 = (id: string) => {
      const [tool = '', variant = ''] = id.split('/');
      return toolContent[tool]?.variants[variant]?.[home.locale]?.h1 ?? 'missing';
    };
    const formats = [
      'images-to-pdf/png',
      'pdf-to-images/png',
      'convert-image/png-to-jpg',
      'convert-image/jpg-to-png',
      'convert-image/webp-to-png',
    ];
    const searches: readonly (readonly [string, readonly string[]])[] = [
      ['5 mb', ['compress-to-size/5mb']],
      ['5MB', ['compress-to-size/5mb']],
      ['٥ ميجا', ['compress-to-size/5mb']],
      ['500 kb', ['compress-to-size/500kb', 'resize-image/500kb']],
      ['480 640', ['resize-image/480x640']],
      ['480x640', ['resize-image/480x640']],
      ['png', formats],
      ['merge', []],
      ['', []],
    ];
    for (const [query, ids] of searches) {
      await field.fill(query);
      await expect(offered, query).toHaveText(ids.map(h1));
      if (ids.length > 0) await expect(status).toContainText(t('search.exact'));
    }
    // Enter leads to it before any tool.
    await field.fill('480 640');
    await expect(page.locator('[data-tool-card]:visible')).toHaveCount(1);
    await field.press('Enter');
    await expect(offered.first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('h1')).toHaveText(h1('resize-image/480x640'));
  });

  test(`public ${home.path} shows every tool and no search field without scripts`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    await answerForProduction(context);
    const page = await context.newPage();
    await page.goto(addressOf(home));
    await expect(page.getByRole('searchbox')).toHaveCount(0);
    await expect(page.getByText(t('search.label'))).toHaveCount(0);
    await expect(page.locator('[data-tool-card]:visible')).toHaveCount(
      groups.flatMap(({ tools }) => tools).length,
    );
    await context.close();
  });

  test(`public ${home.path} leads to its tools and to the privacy page from the top`, async ({
    page,
  }) => {
    await page.goto(addressOf(home));
    const header = page.locator('header');
    await header.getByRole('link', { name: t('nav.tools') }).click();
    await expect(page.locator('#tools')).toBeInViewport();
    await header.getByRole('link', { name: t('nav.privacy') }).click();
    const privacy = pages.find((one) => one.id === 'privacy' && one.locale === home.locale);
    await expect(page).toHaveURL(addressOf(privacy ?? home));
  });
}
