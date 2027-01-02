import { expect, test, type Page } from '@playwright/test';
import { createTranslator, homeWords, toolContent, type Locale } from '@pdf-tools/i18n';
import { tasks } from '@pdf-tools/tools';
import { photoJpeg } from '../fixtures/pictures.ts';
import { sizesFromTheLeft } from '../packages/ui/src/photo-size-text.ts';
import { pdfFile } from './frame.ts';
import { isInjectedLocally } from './no-network.ts';
import { cardOf, homes, openCard } from './open-file-ui.ts';
import { expectContrast, expectTargets, expectTextSizes } from './screen-measures.ts';
import { config, legalPath, listedGroups, nameOfGroup, pages } from './site.ts';

/**
 * The home page with "Open a file": its parts, its search and its groups. The card itself is in
 * "open-file.spec.ts", and the home page of the public site in "public-home.spec.ts".
 */
const nameOfPage = ({ tool, variant }: (typeof pages)[number], locale: Locale) => {
  const text = toolContent[tool?.id ?? ''];
  const own = text?.variants[variant?.id ?? '']?.[locale];
  return (own ? own.h1 : text?.name[locale]) ?? 'missing';
};
const pathOf = (id: string, locale: Locale) =>
  encodeURI(pages.find((one) => one.id === id && one.locale === locale)?.path ?? 'missing');

for (const home of homes) {
  const { locale } = home;
  const t = createTranslator(locale);
  const words = homeWords[locale];
  const groups = listedGroups(locale);

  test(`${home.path} shows every tool in its group by task, with a right count`, async ({
    page,
  }) => {
    await page.goto(home.path);
    await expect(page).toHaveTitle(new RegExp(`^${t('home.pageTitle')}`));
    await expect(page.locator('h1')).toHaveText(t('home.title'));
    expect(groups.map(({ group }) => group)).toEqual(
      tasks.map(({ group }) => group).filter((one) => groups.some(({ group }) => group === one)),
    );
    const panels = page.locator('#tools [data-group-panel]');
    await expect(panels.locator('h3')).toHaveText(
      groups.map(({ group }) => nameOfGroup(locale, group)),
    );
    for (const [at, { tools }] of groups.entries())
      await expect(panels.nth(at)).toContainText(t('group.count', { count: tools.length }));
    const expected = groups.flatMap(({ tools }) => tools.map((tool) => tool.page));
    const rows = page.locator('#tools [data-tool-card]');
    await expect(rows).toHaveCount(expected.length);
    const isMarked = (one: (typeof pages)[number]) =>
      // Sizes on the pages of ID photos run from left to right in every language.
      one.variant?.idPhoto !== undefined && locale === 'ar';
    const links = rows.locator('a.name');
    expect(
      (await links.allInnerTexts()).map((text) => text.replaceAll(/[\u2066-\u2069]/g, '')),
    ).toEqual(
      expected.map((one) => {
        const name = nameOfPage(one, locale);
        return (isMarked(one) ? sizesFromTheLeft(name) : name).replaceAll(/[\u2066-\u2069]/g, '');
      }),
    );
    expect(await links.evaluateAll((all) => all.map((one) => one.getAttribute('href')))).toEqual(
      expected.map(({ path }) => encodeURI(path)),
    );
    // A row can be chosen anywhere on it, not only on its title.
    await rows.first().scrollIntoViewIfNeeded();
    const box = await rows.first().boundingBox();
    await page.mouse.click((box?.x ?? 0) + 4, (box?.y ?? 0) + (box?.height ?? 0) - 4);
    await expect(page).toHaveURL(new RegExp(encodeURI(expected[0]?.path ?? '-')));
  });

  test(`${home.path} says what was measured, and leads to the tools`, async ({ page }) => {
    await page.goto(home.path);
    const has = (id: string) => pages.some((one) => one.id === id && one.locale === locale);
    const order = [
      ...(locale === 'ar' ? ['repair-arabic', 'pdf-to-word'] : ['pdf-to-word', 'repair-arabic']),
      'inspect',
      'ocr',
    ].filter(has);
    const cards = page.getByRole('region', { name: words.measured.title }).getByRole('listitem');
    await expect(cards.locator('h3')).toHaveText(
      order.map((id) => toolContent[id]?.name[locale] ?? '-'),
    );
    for (const [at, id] of order.entries())
      await expect(cards.nth(at).getByRole('link')).toHaveAttribute('href', pathOf(id, locale));
    const how = page.locator('main').getByRole('link', { name: words.measured.how });
    if (!has('guides/how-we-test')) await expect(how).toHaveCount(0);
    else await expect(how).toHaveAttribute('href', pathOf('guides/how-we-test', locale));
  });

  test(`${home.path} finds tools while somebody types, by the arrows and Enter alone`, async ({
    page,
  }) => {
    const requests: string[] = [];
    await openCard(page, locale);
    await page.waitForLoadState('networkidle');
    page.on('request', (request) => {
      if (!isInjectedLocally(request.url())) requests.push(request.url());
    });
    const field = page.getByRole('combobox', { name: t('search.label') });
    const answers = page.getByRole('option');
    const status = page.locator('[data-find] [role=status]');
    const name = (id: string) => toolContent[id]?.name[locale] ?? 'missing';
    await expect(field).toHaveAttribute('aria-expanded', 'false');

    await field.fill(name('merge'));
    await expect(answers.first().locator('strong')).toHaveText(name('merge'));
    await expect(answers.first()).toHaveAttribute('aria-selected', 'true');
    await expect(field).toHaveAttribute('aria-expanded', 'true');
    await expect(status).not.toBeEmpty();

    // A size that has no page of its own goes along to the tool.
    await field.fill('350 kb');
    await field.press('ArrowDown');
    await expect(answers.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(field).toHaveAttribute(
      'aria-activedescendant',
      (await answers.nth(1).getAttribute('id')) ?? '-',
    );
    await field.press('ArrowUp');
    await expect(answers.first()).toHaveAttribute('aria-selected', 'true');
    await expect(answers.first()).toHaveAttribute('href', /#350kb$/);

    await field.fill('qqxzw');
    await expect(answers).toHaveCount(0);
    await expect(page.locator('[data-find] .none')).toContainText(words.search.none);
    await expect(status).toHaveText(words.search.none);

    // Escape closes the list, and then empties the field.
    await field.fill(name('merge'));
    await field.press('Escape');
    await expect(answers).toHaveCount(0);
    await expect(field).toHaveValue(name('merge'));
    await field.press('Escape');
    await expect(field).toHaveValue('');

    expect(requests).toEqual([]);
    await field.fill(locale === 'ar' ? '٢٠٠ كيلوبايت' : '200 KB');
    await field.press('Enter');
    await expect(page.locator('h1')).toHaveText(
      toolContent['compress-to-size']?.variants['200kb']?.[locale]?.h1 ?? '-',
    );
  });

  test(`${home.path} shows every tool and no search without scripts`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(home.path);
    await expect(page.getByRole('combobox')).toHaveCount(0);
    await expect(page.locator('[data-tool-card]:visible')).toHaveCount(
      groups.flatMap(({ tools }) => tools).length,
    );
    await context.close();
  });

  test(`${home.path} leads to its tools and to the privacy page from the top`, async ({
    page,
    viewport,
  }) => {
    await page.goto(home.path);
    const header = page.locator('header');
    if ((viewport?.width ?? 1280) >= 768) {
      await header.getByRole('link', { name: t('nav.tools') }).click();
      await expect(page.locator('#tools')).toBeInViewport();
      await header.getByRole('link', { name: t('nav.privacy') }).click();
    } else {
      // On a phone the card leads to the tools, and the foot of the page to the rest.
      await page.locator('[data-open-card]').getByRole('link', { name: words.card.all }).click();
      await expect(page.locator('#tools')).toBeInViewport();
      await page.locator(`footer a[href="${legalPath('privacy', locale)}"]`).click();
    }
    await expect(page).toHaveURL(legalPath('privacy', locale));
  });
}

test('on a phone the card stands before the search, and in full on the first screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const locale of ['en', 'ar'] as const) {
    const frame = await openCard(page, locale);
    const card = await page.locator('[data-open-card] iframe').boundingBox();
    const search = await page.locator('[data-find]').boundingBox();
    expect(search?.y ?? 0).toBeGreaterThan((card?.y ?? 0) + (card?.height ?? 0));
    await expect(frame.locator('label.button')).toBeInViewport({ ratio: 1 });
    const button = await frame.locator('label.button').boundingBox();
    expect((button?.y ?? 844) + (button?.height ?? 0)).toBeLessThan(844);
  }
});

test('every part can be read and pressed, on a phone and a wide screen, light and dark', async ({
  page,
}) => {
  // As tall as the page: a control that an edge of the window cuts has no room to be measured.
  for (const [width, height] of [
    [390, 6000],
    [1280, 3000],
  ] as const)
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme });
      const frame = await openCard(page);
      const list = page.locator('[data-find]');
      for (const part of [page.locator('main'), frame.locator('body'), list]) {
        // The list lies over what follows.
        if (part === list) await page.getByRole('combobox').fill('pdf');
        await expectTextSizes(part);
        await expectContrast(part);
        await expectTargets(part);
      }
    }
});

test('a size from the search is filled in at the tool', async ({ page }) => {
  await openCard(page);
  const field = page.getByRole('combobox');
  await field.fill('compress to 350 KB');
  await field.press('Enter');
  await expect(page).toHaveURL(/#350kb$/);
  const frame = page.frameLocator('#tool-frame iframe');
  await frame.locator('input[type=file]').setInputFiles(pdfFile('a.pdf', 1));
  await expect(frame.locator('input[type=number]').first()).toHaveValue('350');
  await page.goto('/en/');
  await field.fill('photo under 350 kb');
  await field.press('Enter');
  await frame
    .locator('input[type=file]')
    .setInputFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(photoJpeg({})) });
  await expect(frame.locator('input[name=kilobytes], input[type=number]').last()).toHaveValue(
    '350',
  );
});

/** Every shift from the first picture on, also those that somebody caused. */
const shiftsOf = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let sum = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries())
            sum += (entry as unknown as { value: number }).value;
        }).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => {
          resolve(sum);
        }, 300);
      }),
  );

test('nothing moves while the page, its card and its search arrive', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'only Chromium says what moved');
  for (const [width, height] of [
    [1280, 900],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const locale of ['en', 'ar'] as const) {
      await openCard(page, locale);
      await page.evaluate(() => document.fonts.ready);
      // The fonts of the site take the place of others that are as wide to a pixel or two, as on every page.
      const shifts = await shiftsOf(page);
      expect(shifts, `${locale} at ${String(width)}`).toBeLessThan(0.005);
      await page.getByRole('combobox').fill('pdf');
      await expect(page.getByRole('option').first()).toBeVisible();
      expect(await shiftsOf(page), `${locale} at ${String(width)}, searching`).toBe(shifts);
    }
  }
});

test('the frame is as deep in the home page as in the page of a tool', async ({ page }) => {
  await page.goto('/en/');
  const tools = pages.filter(({ tool, locale }) => tool && locale === 'en');
  /** The elements around the frame, up to the content, of every page as the server gives it. */
  const around = await page.evaluate(
    (paths) =>
      Promise.all(
        paths.map(async (path) => {
          const html = await (await fetch(path)).text();
          const read = new DOMParser().parseFromString(html, 'text/html');
          const names: string[] = [path];
          let one = read.querySelector('#tool-frame iframe')?.parentElement;
          for (; one && one.id !== 'main'; one = one.parentElement) names.push(one.localName);
          return names;
        }),
      ),
    ['/en/', ...tools.map(({ path }) => path)],
  );
  const [home = [], ...others] = around;
  expect(home.length).toBeGreaterThan(1);
  for (const [path, ...names] of others) expect(names, path).toEqual(home.slice(1));
});

test('a page that came from the card looks like the one that is opened by itself', async ({
  page,
  viewport,
}) => {
  const look = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('header, main h1, main h2, #tool-frame, footer')].map((one) => {
        const { x, width } = one.getBoundingClientRect();
        const { color, fontSize, backgroundColor } = getComputedStyle(one);
        return [
          one.localName,
          // The form for another try is empty until it is needed.
          one.id === 'tool-frame' ? '' : one.textContent.trim().slice(0, 40),
          x,
          width,
          color,
          fontSize,
          backgroundColor,
        ];
      }),
    );
  const frame = await openCard(page);
  await frame
    .locator('input[type=file]')
    .setInputFiles({ name: 'a.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('x') });
  await frame.locator('.open-first button').click();
  await expect(page.locator('#tool-frame iframe')).toHaveAttribute('data-tool', 'zip');
  const came = await look();
  await page.goto(pathOf('zip', 'en'));
  expect(viewport).not.toBeNull();
  expect(came).toEqual(await look());
});

test('without the card the page says so, and everything else is there', async ({ page }) => {
  await page.route(`${config.origins.tool}/**`, (route) => route.abort());
  await page.clock.install();
  await page.goto('/en/');
  await page.clock.runFor(11_000);
  await expect(page.locator('[data-recovery]')).toBeVisible();
  await expect(page.locator('#tools [data-tool-card]').first()).toBeVisible();
  await page.unroute(`${config.origins.tool}/**`);
  await page.locator('[data-recovery] button').click();
  await page.clock.resume();
  await cardOf(page);
});
