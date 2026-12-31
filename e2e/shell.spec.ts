import { execFileSync } from 'node:child_process';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, toolContent } from '@pdf-tools/i18n';
import { groupTools } from '@pdf-tools/tools';
import { sizesFromTheLeft } from '../packages/ui/src/photo-size-text.ts';
import { chooseFiles, openTool, pdfFile, toolPages } from './frame.ts';
import { isInjectedLocally } from './no-network.ts';
import { config, legalPath, pages, samplePages, toolLocales } from './site.ts';

const homes = samplePages.filter((page) => page.id === 'home');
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

test('the root redirects to the default locale', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(new RegExp(`/${config.defaultLocale}/$`));
});

test('the root is a redirect of the server, not a page @policy @cross', async ({ request }) => {
  const response = await request.get('/', { maxRedirects: 0 });
  expect(response.status()).toBe(302);
  expect(response.headers().location).toBe(`/${config.defaultLocale}/`);
  // Every response of the site carries its headers, this one too.
  expect(response.headers()['content-security-policy']).toContain("script-src 'self'");
});

for (const { path, locale } of samplePages) {
  test.describe(path, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(path);
    });

    test('puts the skip link first, then the site name and language switcher', async ({
      page,
      browserName,
    }) => {
      test.skip(
        browserName === 'webkit' && process.platform === 'win32',
        'The Windows build of WebKit never moves focus to a link with Tab, on any page.',
      );
      const skip = page.getByRole('link', { name: createTranslator(locale)('nav.skip') });
      await page.keyboard.press('Tab');
      await expect(skip).toBeFocused();
      await expect(skip).toBeInViewport();
      await page.keyboard.press('Tab');
      await expect(page.getByTestId('site-name')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('header nav a').first()).toBeFocused();
    });

    test('moves focus to the content with the skip link', async ({ page }) => {
      await page.locator('a[href="#main"]').focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('main')).toBeFocused();
    });

    test('fits a phone screen without sideways scrolling', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    });

    test('links to the exact source revision', async ({ page }) => {
      const revision =
        config.source.revision ??
        execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
      await expect(page.locator('footer a').first()).toHaveAttribute(
        'href',
        `${config.source.repository}/tree/${revision}`,
      );
      await expect(page.locator('footer a bdi')).toHaveText(revision.slice(0, 7));
    });
  });
}

test('the header mirrors between English and Arabic @cross', async ({ page }) => {
  const nameIsLeftOfSwitcher = async (path: string) => {
    await page.goto(path);
    const name = await page.getByTestId('site-name').boundingBox();
    const switcher = await page.locator('header [data-part=languages]').boundingBox();
    return (name?.x ?? 0) < (switcher?.x ?? 0);
  };
  expect(await nameIsLeftOfSwitcher('/en/')).toBe(true);
  expect(await nameIsLeftOfSwitcher('/ar/')).toBe(false);
});

test('each language loads one font of its own, and English only for headings', async ({ page }) => {
  const fonts = async (path: string) => {
    await page.goto(path);
    return page.evaluate(async () => {
      await document.fonts.ready;
      const nameOf = (family: string) => family.split(',')[0]?.replaceAll(/["']/g, '');
      const all = [...document.querySelectorAll('body, body *')];
      return {
        loaded: [...document.fonts]
          .filter((font) => font.status === 'loaded')
          .map(({ family }) => nameOf(family)),
        headings: all
          .filter((element) => nameOf(getComputedStyle(element).fontFamily) === 'Space Grotesk')
          .filter((element) => element.closest('h1, h2, h3') === null).length,
        h1: nameOf(getComputedStyle(document.querySelector('h1') ?? document.body).fontFamily),
      };
    });
  };
  const english = { loaded: ['Space Grotesk'], headings: 0, h1: 'Space Grotesk' };
  const arabic = { loaded: ['Noto Sans Arabic'], headings: 0, h1: 'Noto Sans Arabic' };
  expect(await fonts('/en/')).toEqual(english);
  expect(await fonts('/ar/')).toEqual(arabic);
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

for (const { path } of pages.filter(({ id }) => id === 'home')) {
  test(`${path} has no tall empty area beside a group, however many tools it has`, async ({
    page,
  }) => {
    await page.goto(path);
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

  test(`${home.path} shows every tool as a row, in groups with a heading`, async ({ page }) => {
    await page.goto(home.path);
    const panels = page.locator('main [data-group-panel]');
    await expect(panels.locator('h2')).toHaveText(groups.map(({ group }) => t(`group.${group}`)));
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
    // Without its accents, as most people type it.
    es: { size: 'comprimir a 200 KB', other: 'CONTRASEÑA', none: 'cebra' },
    de: { size: 'komprimieren auf 200 KB', other: 'KENNWORT', none: 'zebra' },
    it: { size: 'comprimere a 200 KB', other: 'PASSWORD', none: 'zebra' },
    fr: { size: 'compresser a 200 Ko', other: 'MOT DE PASSE', none: 'zèbre' },
    pt: { size: 'comprimir para 200 KB', other: 'SENHA', none: 'zebra' },
  }[home.locale];

  test(`${home.path} finds tools by name, line and other words`, async ({ page }) => {
    const requests: string[] = [];
    await page.goto(home.path, { waitUntil: 'networkidle' });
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

  test(`${home.path} offers the page for an exact need, by size, by pixels and by format`, async ({
    page,
  }) => {
    await page.goto(home.path);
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

  test(`${home.path} shows every tool and no search field without scripts`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(home.path);
    await expect(page.getByRole('searchbox')).toHaveCount(0);
    await expect(page.getByText(t('search.label'))).toHaveCount(0);
    await expect(page.locator('[data-tool-card]:visible')).toHaveCount(
      groups.flatMap(({ tools }) => tools).length,
    );
    await context.close();
  });

  test(`${home.path} leads to its tools and to the privacy page from the top`, async ({ page }) => {
    await page.goto(home.path);
    const header = page.locator('header');
    await header.getByRole('link', { name: t('nav.tools') }).click();
    await expect(page.locator('#tools')).toBeInViewport();
    await header.getByRole('link', { name: t('nav.privacy') }).click();
    await expect(page).toHaveURL(legalPath('privacy', home.locale));
  });
}

test('the top of every page is dark in both colour schemes, and the rest follows', async ({
  page,
}) => {
  const grounds = async (colorScheme: 'light' | 'dark') => {
    await page.emulateMedia({ colorScheme });
    return page.evaluate(() =>
      ['header', 'main > [data-zone=top]', 'body'].map((selector) => {
        const element = document.querySelector(selector) ?? document.documentElement;
        return getComputedStyle(element).backgroundColor;
      }),
    );
  };
  const dark = 'rgb(11, 18, 32)';
  for (const { path } of samplePages.filter(({ legal }) => legal === undefined)) {
    await page.goto(path);
    expect(await grounds('light'), path).toEqual([dark, dark, 'rgb(243, 244, 246)']);
    expect(await grounds('dark'), path).toEqual([dark, dark, dark]);
  }
});

for (const { path, locale, tool } of toolPages.filter((page) => page.id === 'merge')) {
  test(`${path} says where it is and that it runs on the device`, async ({ page }) => {
    const t = createTranslator(locale);
    await page.goto(path);
    const trail = page.getByRole('navigation', { name: t('tool.breadcrumb') });
    const group = tool?.group ?? 'edit';
    await expect(trail.getByRole('link')).toHaveText([t('nav.tools'), t(`group.${group}`)]);
    await expect(page.locator('[data-local]')).toHaveText(t('tool.local'));
    // The arrow points on, whichever way the text runs.
    const arrow = trail.locator('svg');
    const flip = await arrow.evaluate((icon) => getComputedStyle(icon).scale);
    expect(flip).toBe(locale === 'ar' ? '-1 1' : 'none');
    await trail.getByRole('link').last().click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/#group-${group}$`));
  });
}

test('every tool with exact-need pages and each of those pages link to one another', async ({
  request,
}) => {
  const withVariants = pages.filter(({ tool }) => tool?.variants !== undefined);
  expect(withVariants.length).toBeGreaterThan(40);
  for (const { id, path, locale, tool } of withVariants) {
    const html = await (await request.get(encodeURI(path))).text();
    const block = /<section data-exact[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
    // The tool itself comes first, then its pages in order, without the page that is open.
    const family = pages.filter(
      (page) => page.tool === tool && page.locale === locale && page.id !== id,
    );
    expect(
      [...block.matchAll(/href="([^"]*)"/g)].map(([, href]) => href),
      path,
    ).toEqual(family.map((page) => encodeURI(page.path)));
    // All its pages may be in other languages, and then there is no heading either.
    if (family.length === 0) {
      expect(block, path).toBe('');
      continue;
    }
    const t = createTranslator(locale);
    const heading =
      tool?.variantsAre === 'scans'
        ? JSON.stringify(
            toolContent[tool.id]?.labels[locale].scans?.['pages'] ??
              // Where only the page for scans reads them, it has the words.
              toolContent[tool.id]?.variants['scan']?.[locale]?.scans?.['pages'],
          ).slice(1, -1)
        : t(tool?.variantsAre === 'formats' ? 'tool.formats' : 'tool.sizes');
    expect(block, path).toContain(heading);
    // It follows the questions.
    const questions = html.indexOf(createTranslator(locale)('tool.faq'));
    expect(html.indexOf('<section data-exact'), path).toBeGreaterThan(questions);
  }
});

// One test for each language: all pages in one took a slow runner over 90 seconds.
for (const locale of new Set(pages.map((one) => one.locale)))
  test(`${locale}: a page for an exact need says what was measured, and links to the next one`, async ({
    page,
  }) => {
    test.slow();
    for (const { path, tool, variant } of pages.filter(
      (one) => one.variant && one.locale === locale,
    )) {
      const details = toolContent[tool?.id ?? '']?.variants[variant?.id ?? '']?.[locale]?.details;
      if (details === undefined) throw new Error(`${path} has no facts`);
      await page.goto(path, { waitUntil: 'commit' });
      const section = page.locator('[data-details]');
      await expect(section.locator('h2')).toHaveText(details.heading);
      await expect(section.locator('h3')).toHaveText(details.items.map(({ name }) => name));
      const id = [tool?.id, details.next.variant].filter(Boolean).join('/');
      const next = pages.find((one) => one.id === id && one.locale === locale);
      await expect(section.getByRole('link')).toHaveAttribute('href', encodeURI(next?.path ?? '-'));
    }
  });

test('every tool and variant page leads on to its group and to related tools', async ({
  request,
}) => {
  const linksIn = (html: string, name: string) => {
    const block = new RegExp(`<section data-${name}[\\s\\S]*?</section>`).exec(html)?.[0] ?? '';
    return [...block.matchAll(/href="([^"]*)"/g)].map(([, href]) => href);
  };
  for (const { path, locale, tool } of pages) {
    if (tool === undefined) continue;
    const html = await (await request.get(encodeURI(path))).text();
    const siblings = listedGroups(locale)
      .filter(({ group }) => group === tool.group)
      .flatMap(({ tools }) => tools.map(({ page }) => page))
      .filter((page) => page.tool?.id !== tool.id);
    const pathOf = (page: { path: string }) => encodeURI(page.path);
    expect(linksIn(html, 'more'), path).toEqual(siblings.map(pathOf));
    const wanted = tool.related.map((other) => {
      const found = pages.find((page) => page.id === other && page.locale === locale);
      if (found === undefined) throw new Error(`No page "${other}"`);
      return found;
    });
    // Those of the same group are in the block above.
    expect(linksIn(html, 'related'), path).toEqual(
      [
        ...wanted.filter((page) => page.tool?.group !== tool.group),
        ...pages.filter(
          (page) => page.locale === locale && tool.relatedTables?.includes(page.id) === true,
        ),
      ].map(pathOf),
    );
  }
});

test('the tool and the page around it are one surface in both colour schemes', async ({ page }) => {
  const frame = await openTool(page);
  await chooseFiles(frame, [pdfFile('one.pdf', 1), pdfFile('two.pdf', 1)]);
  const accents = { light: 'rgb(4, 120, 87)', dark: 'rgb(52, 211, 153)' };
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    const groundOf = (element: Element) => getComputedStyle(element).backgroundColor;
    const around = await page.locator('#tool-frame').evaluate(groundOf);
    expect(await frame.locator('body').evaluate(groundOf)).toBe(around);
    // Colours fade, so the last one counts.
    await expect(frame.locator('[data-action=start]')).toHaveCSS(
      'background-color',
      accents[colorScheme],
    );
  }
});

for (const locale of toolLocales) {
  test(`${locale}: the answer about hidden parts on the page of crop leads to redact`, async ({
    page,
  }) => {
    const [crop, redact] = ['crop', 'redact'].map((id) =>
      toolPages.find((item) => item.id === id && item.locale === locale),
    );
    await page.goto(crop?.path ?? '');
    const link = page.locator('[data-answer-link] a');
    await expect(link).toHaveText(toolContent.redact?.page[locale].h1 ?? '-');
    await link.click();
    await expect(page).toHaveURL(new URL(redact?.path ?? '', page.url()).href);
  });
}
