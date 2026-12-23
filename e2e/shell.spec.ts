import { execFileSync } from 'node:child_process';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createTranslator, toolContent } from '@pdf-tools/i18n';
import { groupTools } from '@pdf-tools/tools';
import { toolPages } from './frame.ts';
import { config, pages, samplePages } from './site.ts';

test('the root redirects to the default locale', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(new RegExp(`/${config.defaultLocale}/$`));
});

test('the root is a redirect of the server, not a page', async ({ request }) => {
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

    for (const colorScheme of ['light', 'dark'] as const) {
      test(`has no accessibility problems in ${colorScheme} colours`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
      });
    }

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

test('the header mirrors between English and Arabic', async ({ page }) => {
  const nameIsLeftOfSwitcher = async (path: string) => {
    await page.goto(path);
    const name = await page.getByTestId('site-name').boundingBox();
    const switcher = await page.locator('header nav').boundingBox();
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

for (const home of samplePages.filter((page) => page.id === 'home')) {
  test(`${home.path} shows every tool as a card, in groups with a heading`, async ({ page }) => {
    await page.goto(home.path);
    const t = createTranslator(home.locale);
    const listed = toolPages.flatMap((toolPage) =>
      toolPage.locale === home.locale && toolPage.indexable && toolPage.tool
        ? [{ group: toolPage.tool.group, page: toolPage }]
        : [],
    );
    const groups = groupTools(listed);
    await expect(page.locator('main h3')).toHaveText(
      groups.map(({ group }) => t(`group.${group}`)),
    );
    const expected = groups.flatMap(({ tools }) => tools.map((tool) => tool.page));
    const cards = page.locator('main [data-tool-card]');
    await expect(cards).toHaveCount(expected.length);
    for (const [index, toolPage] of expected.entries()) {
      const card = cards.nth(index);
      const { h1 } = toolContent[toolPage.id]?.page[home.locale] ?? {};
      const summary = toolContent[toolPage.id]?.summary[home.locale];
      await expect(card.getByRole('link')).toHaveAccessibleName(h1 ?? '');
      await expect(card.getByRole('link')).toHaveAttribute('href', encodeURI(toolPage.path));
      await expect(card.locator('p')).toHaveText(summary ?? '');
    }
    // A card can be chosen anywhere on it, not only on its title.
    const box = await cards.first().boundingBox();
    await page.mouse.click((box?.x ?? 0) + 4, (box?.y ?? 0) + (box?.height ?? 0) - 4);
    await expect(page).toHaveURL(new RegExp(encodeURI(expected[0]?.path ?? '-')));
  });
}

test('every tool and variant page leads on to related tools in its own language', async ({
  request,
}) => {
  const withTool = pages.filter(({ tool }) => tool !== undefined);
  for (const { path, locale, tool, variant } of withTool) {
    const html = await (await request.get(encodeURI(path))).text();
    const block = /<section data-related[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
    expect(block).toContain(createTranslator(locale)('tool.related'));
    const ids = [...(variant && tool ? [tool.id] : []), ...(tool?.related ?? [])];
    const expected = ids.map((id) => {
      const found = pages.find((page) => page.id === id && page.locale === locale);
      return encodeURI(found?.path ?? 'missing');
    });
    expect([...block.matchAll(/href="([^"]*)"/g)].map(([, href]) => href)).toEqual(expected);
  }
});
