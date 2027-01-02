import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
import { createTranslator, toolContent } from '@pdf-tools/i18n';
import { chooseFiles, openTool, pdfFile, toolPages } from './frame.ts';
import { config, listedGroups, nameOfGroup, pages, samplePages, toolLocales } from './site.ts';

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
      await expect(page.locator('header nav :is(a, summary):visible').first()).toBeFocused();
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

test('the top of every page is dark in both colour schemes, and the rest follows', async ({
  page,
}) => {
  const grounds = async (colorScheme: 'light' | 'dark') => {
    await page.emulateMedia({ colorScheme });
    return page.evaluate(() =>
      ['header', 'main > [data-zone=top], .hero', 'body'].map((selector) => {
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
    await expect(trail.getByRole('link')).toHaveText([t('nav.tools'), nameOfGroup(locale, group)]);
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
