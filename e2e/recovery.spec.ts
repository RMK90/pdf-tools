import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { catalogues, createTranslator } from '@pdf-tools/i18n';
import { mergePages, openTool, toolOrigin } from './frame.ts';
import { config, pages, siteLocales } from './site.ts';

/** What a visitor sees when the tool does not start, whichever of its files was lost on the way. */

/**
 * Loses every request for a script of one site until the connection is back, which the function that
 * is returned brings about. Losing one is not enough: Firefox asks again by itself.
 */
async function loseScripts(page: Page, origin: string): Promise<() => void> {
  let isLost = true;
  await page.route(
    (url) => url.origin === origin && url.pathname.endsWith('.js'),
    (route) => (isLost ? route.abort('connectionreset') : route.fallback()),
  );
  return () => {
    isLost = false;
  };
}

const inputOf = (page: Page) => page.frameLocator('#tool-frame iframe').locator('input[type=file]');

for (const { path, locale } of mergePages) {
  const t = createTranslator(locale);
  const parts = (page: Page) => ({
    message: page.locator('#tool-frame').getByRole('status'),
    retry: page.getByRole('button', { name: t('tool.retry'), exact: true }),
  });

  test(`${path} offers to try again when the tool has not started after 10 seconds`, async ({
    page,
  }) => {
    await page.clock.install();
    const reconnect = await loseScripts(page, toolOrigin);
    await page.goto(path);
    const { message, retry } = parts(page);
    await page.clock.fastForward(8000);
    await expect(retry).toBeHidden();
    await page.clock.fastForward(2000);
    await expect(message).toHaveText(t('tool.notStarted'));
    await expect(retry).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);

    const height = await page.locator('#tool-frame').evaluate((box) => box.clientHeight);
    reconnect();
    await retry.focus();
    await page.keyboard.press('Enter');
    await expect(retry).toBeHidden();
    // The button is gone, so the focus goes to the place of the tool, which has a name to read out.
    await expect(page.locator('#tool-frame')).toBeFocused();
    await expect(inputOf(page)).toBeAttached();
    await page.clock.fastForward(20_000);
    await expect(retry).toBeHidden();
    // Nothing on the page moves when the message comes or goes.
    expect(await page.locator('#tool-frame').evaluate((box) => box.clientHeight)).toBe(height);
    expect(new URL(page.url()).search).toBe('');
  });

  test(`${path} offers it again when the second try fails too`, async ({ page }) => {
    await page.clock.install();
    await loseScripts(page, toolOrigin);
    await page.goto(path);
    const { retry } = parts(page);
    await page.clock.fastForward(10_000);
    await retry.click();
    await expect(retry).toBeHidden();
    await page.clock.fastForward(10_000);
    await expect(retry).toBeVisible();
  });

  // Seen on staging: the only script of the page did not arrive, so nothing in it can help.
  test(`${path} offers it without its own script, and then loads the page again`, async ({
    page,
  }) => {
    const reconnect = await loseScripts(page, config.origins.shell);
    await page.goto(path);
    const { message, retry } = parts(page);
    await expect(retry).toBeHidden();
    const delays = await page.locator('[data-recovery]').evaluate((box) =>
      box.getAnimations().map((animation) => {
        const { delay } = animation.effect?.getTiming() ?? {};
        animation.finish();
        return delay;
      }),
    );
    expect(delays).toEqual([10_000]);
    // No script wrote it, so the styles say it.
    await expect(message).toBeVisible();
    const said = await message.evaluate((own) => getComputedStyle(own, '::before').content);
    expect(JSON.parse(said)).toBe(t('tool.notStarted'));
    expect(await message.ariaSnapshot()).toContain(t('tool.notStarted'));
    reconnect();
    await retry.click();
    await expect(inputOf(page)).toBeAttached();
    await expect(retry).toBeHidden();
  });

  test(`${path} fits the message on a narrow phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.clock.install();
    await loseScripts(page, toolOrigin);
    await page.goto(path);
    await page.clock.fastForward(10_000);
    const { message, retry } = parts(page);
    await expect(message).toBeInViewport({ ratio: 0.01 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    const box = await retry.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });
}

test('a tool that started shows no message', async ({ page }) => {
  await page.clock.install();
  await openTool(page);
  await page.clock.fastForward(30_000);
  await expect(page.locator('#tool-frame iframe')).toHaveAttribute('data-status', 'idle');
  await expect(page.locator('[data-recovery]')).toBeHidden();
});

for (const locale of siteLocales) {
  const t = createTranslator(locale);
  const own = pages.filter((page) => page.locale === locale && page.tool !== undefined);
  // A tool, and a page for an exact need, which has the same tool in it.
  const two = [own.find(({ variant }) => !variant), own.find(({ variant }) => variant)];
  for (const one of two) {
    test(`${one?.path ?? locale} says without scripts that the tool needs them @cross`, async ({
      browser,
    }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(one?.path ?? 'missing');
      const line = page.locator('#tool-frame [data-needs-scripts]');
      await expect(line).toBeVisible();
      await expect(line).toHaveText(t('tool.needsScripts'));
      await expect(line).toBeInViewport();
      // Another try would not help, now or after ten seconds.
      await expect(page.locator('[data-recovery]')).toBeHidden();
      await expect(page.locator('[data-recovery]')).toHaveCSS('animation-name', 'none');
      await context.close();
    });
  }

  test(`${locale}: with scripts nobody sees that line`, async ({ page }) => {
    await page.goto(two[0]?.path ?? 'missing');
    await expect(page.locator('[data-needs-scripts]')).toHaveCount(0);
    await expect(page.locator('#tool-frame noscript')).toBeHidden();
    await expect(page.locator('#tool-frame iframe')).toBeVisible();
  });
}

/** As a program that runs no script gets it, such as the crawler of an assistant. */
function plainText(html: string): string {
  const signs: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"' };
  return html.replace(
    /&(?:#(\d+)|(\w+));/g,
    (whole, code: string | undefined, name: string | undefined) =>
      code === undefined ? (signs[name ?? ''] ?? whole) : String.fromCodePoint(Number(code)),
  );
}

test('no page of a tool says in its file that something failed', async ({ request }) => {
  test.skip(test.info().project.name !== 'chromium', 'it asks for files, in no browser');
  test.slow();
  const toolPages = pages.filter(({ tool }) => tool !== undefined);
  expect(toolPages.length).toBeGreaterThan(100);
  const look = async ({ path: pathname, locale }: (typeof toolPages)[number]) => {
    const failures = Object.entries<string | object>(catalogues[locale])
      .filter(([key]) => /^error\.|^tool\.(?:notStarted|retry|tryRepair)$/.test(key))
      .flatMap(([key, text]) =>
        (typeof text === 'string' ? [text] : Object.values<string>({ ...text })).flatMap((one) =>
          // Each part that is long enough to be the sentence itself.
          one.split(/\{\w+\}/).flatMap((part) => (part.length > 5 ? [[key, part] as const] : [])),
        ),
      );
    expect(failures.map(([key]) => key)).toContain('tool.notStarted');
    // With a sign of the right page, and not of another one in its place.
    const places = [
      [config.origins.shell, `<html lang="${locale}"`],
      [toolOrigin, '<div id="tool"></div>'],
    ] as const;
    await Promise.all(
      places.map(async ([origin, sign]) => {
        const answer = await request.get(new URL(pathname, origin).href);
        expect(answer.status(), `${origin}${pathname}`).toBe(200);
        const html = plainText(await answer.text());
        expect(html).toContain(sign);
        const said = failures.filter(([, part]) => html.includes(part)).map(([key]) => key);
        expect(said, `${origin}${pathname}`).toEqual([]);
      }),
    );
  };
  for (let first = 0; first < toolPages.length; first += 10)
    await Promise.all(toolPages.slice(first, first + 10).map(look));
});
