import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { loadSiteConfig } from '@pdf-tools/config';
import { createTranslator, legalContentWithAds, hasLegalPages } from '@pdf-tools/i18n';
import { adBuilds, adUnits } from '../playwright.config.ts';
import { chooseFiles, controls, download, merge, pdfFile, press } from './frame.ts';
import { isAskedOfGoogle, standInForGoogle } from './google-ads.ts';
import { expectNoNetwork } from './no-network.ts';
import { config, pages, siteLocales } from './site.ts';
import { expectValuesInPlace } from './values.ts';

/**
 * The build that goes live once ads are turned on, with a stand-in for Google. What the page around
 * the tool may do changes with ads. What the tool does must not.
 */
const build = adBuilds.find(({ slots }) => slots === undefined);
if (build === undefined) throw new Error('There is no build with the default places for ads');
const { origin: shell, tool, folder } = build;
const { ads } = loadSiteConfig({ FEATURE_ADS: 'true', AD_UNITS: adUnits });
const manifest = JSON.parse(
  readFileSync(
    new URL(`../apps/tool-frame/${folder}/asset-manifest.json`, import.meta.url),
    'utf8',
  ),
) as string[];

const samples = pages.filter(
  ({ id, variant }) => variant === undefined && /^(home|merge)$/.test(id),
);
const mergePages = samples.filter(({ id }) => id === 'merge');
const withoutAds = [
  ...pages.filter(({ legal }) => legal !== undefined).map(({ path, locale }) => ({ path, locale })),
  ...siteLocales.map((locale) => ({ path: `/${locale}/no-such-page/`, locale })),
];

const violations = (page: Page) =>
  page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { violations: seen });
    document.addEventListener('securitypolicyviolation', ({ effectiveDirective, blockedURI }) => {
      if (!blockedURI.includes('kaspersky-labs')) seen.push(`${effectiveDirective} ${blockedURI}`);
    });
  });
const violated = (page: Page) =>
  page.evaluate(() => (window as unknown as { violations: string[] }).violations);

/** The ad units on the page, with what matters of each. */
const unitsOf = (page: Page) =>
  page.locator('ins').evaluateAll((all) =>
    all.map((unit) => {
      const { width, height } = unit.getBoundingClientRect();
      const space = unit.parentElement?.getBoundingClientRect();
      return {
        place: unit.closest('aside')?.getAttribute('data-ad-slot'),
        unit: (unit as HTMLElement).dataset.adSlot,
        client: (unit as HTMLElement).dataset.adClient,
        test: (unit as HTMLElement).dataset.adtest,
        fits: width === space?.width && height === space.height && width > 0,
        filled: unit.querySelector('iframe') !== null,
      };
    }),
  );
const settled = (page: Page) =>
  expect
    .poll(async () => {
      const places = await page.locator('aside[data-ad-slot]:visible').count();
      const filled = (await unitsOf(page)).filter((unit) => unit.filled).length;
      return places > 0 && filled === places;
    })
    .toBe(true);

for (const { path, id } of samples) {
  test(`${path} fills the places that are shown, and nothing else`, async ({ page, context }) => {
    const google = await standInForGoogle(context);
    await violations(page);
    await page.goto(shell + path);
    await settled(page);

    const visible = await page
      .locator('aside[data-ad-slot]:visible')
      .evaluateAll((all) => all.map((place) => place.getAttribute('data-ad-slot') ?? ''));
    expect(visible.every((name) => ads.slots[name]?.enabled)).toBe(true);
    const units = await unitsOf(page);
    expect(units).toEqual(
      visible.map((place) => ({
        place,
        unit: ads.units[place],
        client: `ca-${ads.provider.publisher}`,
        test: 'on',
        fits: true,
        filled: true,
      })),
    );
    if ((page.viewportSize()?.width ?? 0) < 768) expect(units.length).toBeLessThanOrEqual(3);

    // The one script the site admits, once, and then what it loads. Nobody else is asked.
    const scripts = google.asked.filter((request) => request.resourceType() === 'script');
    expect(scripts.map((request) => request.url())).toEqual([
      `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-${ads.provider.publisher}`,
    ]);
    expect(google.others).toEqual([]);
    expect(await violated(page)).toEqual([]);

    // Each ad is in a frame of another site, which our page cannot reach into, nor it into ours.
    const frames = await page
      .locator('ins iframe')
      .evaluateAll((all) =>
        all.map((frame) => (frame as HTMLIFrameElement).contentDocument === null),
      );
    expect(frames).toEqual(units.map(() => true));

    // Our page around the ads. What Google puts into its frames is not ours.
    const found = await new AxeBuilder({ page }).exclude('ins').exclude('iframe').analyze();
    expect(found.violations.map((violation) => violation.id)).toEqual([]);

    if (id === 'merge') {
      const toolBox = await page.locator('#tool-frame').boundingBox();
      for (const place of await page.locator('aside[data-ad-slot]:visible').all()) {
        const box = await place.boundingBox();
        if (toolBox === null || box === null) throw new Error('Not drawn');
        const gap = Math.max(
          box.y - (toolBox.y + toolBox.height),
          toolBox.y - (box.y + box.height),
          box.x - (toolBox.x + toolBox.width),
          toolBox.x - (box.x + box.width),
        );
        expect(gap).toBeGreaterThanOrEqual(ads.adMinDistancePx);
      }
    }
  });

  test(`${path} sends the strict policy, and still refuses other scripts @policy @cross`, async ({
    page,
    context,
    request,
  }) => {
    const policy = (await request.get(shell + path)).headers()['content-security-policy'];
    // One for each set of scripts that a page of ours can have.
    expect(policy?.replace(/(?:'sha256-[\w+/]+=' )+/g, 'HASHES ').split('; ')).toEqual([
      "script-src HASHES 'unsafe-inline' 'unsafe-eval' 'strict-dynamic' https: http:",
      `frame-src ${tool} blob: https:`,
      "object-src 'none'",
      "base-uri 'none'",
    ]);
    await standInForGoogle(context);
    await page.route(shell + path, async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        '<main',
        '<script>window.inline = true</script><script src="https://ads.example/x.js"></script><main',
      );
      await route.fulfill({ response, body });
    });
    await violations(page);
    await page.goto(shell + path);
    await settled(page);
    expect(await violated(page)).toHaveLength(2);
    expect(await page.evaluate(() => 'inline' in window)).toBe(false);
  });
}

for (const { path, locale } of withoutAds) {
  test(`${path} carries no ads, and still offers the choice`, async ({ page, context }) => {
    const google = await standInForGoogle(context, { hasChoice: true });
    await page.goto(shell + encodeURI(decodeURI(path)));
    const t = createTranslator(locale);
    await expect(page.getByRole('button', { name: t('footer.privacySettings') })).toBeVisible();
    await expect(page.locator('ins, aside')).toHaveCount(0);
    expect(google.asked.filter((request) => request.url().includes('/pagead/ads?'))).toEqual([]);
  });
}

for (const { path, locale } of samples) {
  const name = createTranslator(locale)('footer.privacySettings');

  test(`${path} offers "${name}" only where Google says that a choice exists`, async ({
    page,
    context,
  }) => {
    await standInForGoogle(context, { hasChoice: true });
    await page.goto(shell + path);
    const button = page.locator('footer').getByRole('button', { name });
    await button.click();
    await expect(page.locator('dialog')).toBeVisible();
    const found = await new AxeBuilder({ page }).include('footer').analyze();
    expect(found.violations.map(({ id }) => id)).toEqual([]);
  });

  test(`${path} has no "${name}" anywhere else`, async ({ page, context }) => {
    await standInForGoogle(context);
    await page.goto(shell + path);
    await settled(page);
    await expect(page.locator('[data-privacy-settings]')).toBeHidden();
  });
}

test('an ad goes when its place changes size, and is not asked for again', async ({
  page,
  context,
}) => {
  const google = await standInForGoogle(context);
  const asked = () =>
    google.asked.filter((request) => request.url().includes('/pagead/ads?')).length;
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${shell}/en/merge-pdf/`);
  await settled(page);
  const places = async () => (await unitsOf(page)).map(({ place }) => place);
  const [before, had] = [asked(), await places()];
  await page.setViewportSize({ width: 800, height: 800 });
  const stays = had.filter((place) => {
    const { tablet, desktop } = ads.slots[place ?? ''] ?? {};
    return String(tablet) === String(desktop);
  });
  expect(stays).not.toEqual([]);
  expect(stays).not.toEqual(had);
  await expect.poll(places).toEqual(stays);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(300);
  expect(asked()).toBe(before);
});

test('ads come also when the tool does not start', async ({ page, context }) => {
  await standInForGoogle(context);
  await page.clock.install();
  await page.route(`${tool}/**`, (route) => route.abort());
  await page.goto(`${shell}/en/merge-pdf/`);
  await expect(page.locator('#tool-frame')).toHaveAttribute('data-frame', 'waiting');
  await page.clock.runFor(11_000);
  await expect(page.locator('#tool-frame')).toHaveAttribute('data-frame', 'late');
  await settled(page);
});

test('going on with another tool leaves the ads as they are and asks for none', async ({
  page,
  context,
}) => {
  const google = await standInForGoogle(context);
  await violations(page);
  await page.goto(`${shell}/en/merge-pdf/`);
  await expect(page.locator('#tool-frame iframe')).toHaveAttribute('data-status', 'idle');
  const frame = page.frames().find((candidate) => candidate.url().startsWith(tool));
  if (frame === undefined) throw new Error('The tool frame did not load');
  await settled(page);
  const asked = () =>
    google.asked.filter((request) => request.url().includes('/pagead/ads?')).length;
  const before = [asked(), await unitsOf(page)];
  await chooseFiles(frame, [pdfFile('one.pdf', 2), pdfFile('two.pdf', 1)]);
  await merge(frame);
  await press(frame.locator('[data-next=compress]'));
  await expect(page).toHaveURL(`${shell}/en/compress-pdf/`);
  await expect(frame.locator('[data-file=ready]')).toHaveCount(1);
  expect([asked(), await unitsOf(page)]).toEqual(before);
  expect(await violated(page)).toEqual([]);
});

/** The one that matters most: ads around the tool change nothing about what the tool sends. */
for (const { path, locale } of mergePages) {
  test(`${path} sends nothing from the tool while ads around it do @cross`, async ({
    page,
    context,
  }) => {
    const google = await standInForGoogle(context, { hasChoice: true });
    let frame: Frame = page.mainFrame();
    let before = 0;
    await expectNoNetwork(page, {
      site: { shell, tool, manifest },
      // The tool knows none of these addresses.
      isAroundTool: (request) => isAskedOfGoogle(request.url()),
      async load() {
        await page.goto(shell + path);
        await expect(page.locator('#tool-frame iframe')).toHaveAttribute('data-status', 'idle');
        const found = page.frames().find((candidate) => candidate.url().startsWith(tool));
        if (found === undefined) throw new Error('The tool frame did not load');
        frame = found;
        await settled(page);
        await chooseFiles(frame, [pdfFile('one.pdf', 2), pdfFile('two.pdf', 1)]);
      },
      async operate() {
        before = google.asked.length;
        await merge(frame);
        const { done } = controls(frame, locale).texts;
        await expect(frame.getByRole('heading', { name: done })).toBeFocused();
        await download(page, frame);
        // The ads were not quiet meanwhile, or this would prove nothing.
        await expect.poll(() => google.asked.length).toBeGreaterThan(before);
      },
    });
    expect(google.asked.some((request) => request.frame() === frame)).toBe(false);
    // Google cannot put anything into the tool or the storage of its origin either.
    expect(await frame.evaluate(() => [document.cookie, localStorage.length])).toEqual(['', 0]);
    expect(await frame.locator('script[src*="google"], ins, iframe').count()).toBe(0);
  });
}

for (const { path, locale } of pages.filter(({ legal }) => legal === 'privacy')) {
  test(`${path} says what ads change`, async ({ page, context }) => {
    await standInForGoogle(context);
    await page.goto(shell + encodeURI(path));
    const text = legalContentWithAds.privacy[hasLegalPages(locale) ? locale : 'en'];
    await expect(page.locator('h2')).toHaveText(text.sections.map(({ heading }) => heading));
    await expect(page.locator('time')).toHaveAttribute('datetime', '2026-12-26');
    const main = page.locator('main');
    expect(await main.innerText()).not.toMatch(/[{}]| [,.،]/);
    const section = page.locator('section[aria-labelledby=third-parties]');
    for (const address of [
      'https://policies.google.com/technologies/partner-sites',
      'https://adssettings.google.com',
    ]) {
      await expect(section.locator(`a[href="${address}"]`)).toHaveCount(1);
    }
    if (locale === 'ar') await expectValuesInPlace(page, ['Google', config.operator.name]);
    // Every Latin name stands apart from the sentence around it, as the operator does.
    const loose = await section.locator('p').evaluateAll((all) =>
      all.map((text) => {
        const copy = text.cloneNode(true) as HTMLElement;
        copy.querySelectorAll('bdi').forEach((name) => {
          name.remove();
        });
        return copy.textContent;
      }),
    );
    expect(loose.filter((text) => text.includes('Google'))).toEqual([]);
    const { violations: found } = await new AxeBuilder({ page }).analyze();
    expect(found.map(({ id }) => id)).toEqual([]);
  });
}
