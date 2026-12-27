import { expect, test } from '@playwright/test';
import { config, samplePages } from '../e2e/site.ts';
import { toolOrigin } from '../e2e/frame.ts';

const own = [config.origins.shell, config.origins.tool];

/** Addresses that never leave the browser: results, chosen files, inline pictures. */
const isLocal = (url: string) => url.startsWith('blob:') || url.startsWith('data:');

const LOADER =
  /^https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-\d+$/;

for (const { path } of samplePages) {
  test(`${path} asks nothing of ${config.flags.ads ? 'anyone but Google' : 'any other host'} @smoke`, async ({
    page,
  }) => {
    const requested: string[] = [];
    page.context().on('request', (request) => requested.push(request.url()));
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const others = requested.filter((url) => !isLocal(url) && !own.includes(new URL(url).origin));
    // With ads, the one script the pages admit, and what it loads.
    if (config.flags.ads) expect(others[0]).toMatch(LOADER);
    else expect(others).toEqual([]);
    expect(requested.length).toBeGreaterThan(1);
  });
}

/** The real script of Google under the policy of the site, which no test in CI can show. */
test('Google runs under the policy, and shows its ads in frames of its own @smoke', async ({
  page,
}) => {
  test.skip(!config.flags.ads, 'this site has no ads');
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { violations: seen });
    document.addEventListener('securitypolicyviolation', ({ effectiveDirective, blockedURI }) =>
      seen.push(`${effectiveDirective} ${blockedURI}`),
    );
  });
  const asked = page.waitForRequest((request) => request.url().includes('/pagead/ads?'));
  await page.goto('/en/merge-pdf/');
  await asked;
  await expect(page.locator('aside ins[data-ad-status]').first()).toBeAttached();
  const frames = await page.locator('iframe').evaluateAll((all) =>
    all.map((frame) => ({
      src: (frame as HTMLIFrameElement).src,
      canBeReached: (frame as HTMLIFrameElement).contentDocument !== null,
    })),
  );
  expect(frames.length).toBeGreaterThan(1);
  expect(frames.filter(({ canBeReached }) => canBeReached)).toEqual([]);
  expect(
    await page.evaluate(() => (window as unknown as { violations: string[] }).violations),
  ).toEqual([]);
  const tool = page.frames().find((frame) => frame.url().startsWith(toolOrigin));
  expect(tool?.childFrames()).toEqual([]);
});

test('the language switcher leads to the same page in Arabic', async ({ page }) => {
  await page.goto('/en/');
  // One link for two languages, a menu for more (D-154).
  if (config.locales.length > 2) await page.locator('header nav summary').last().click();
  await page.locator('header nav a[hreflang=ar]').last().click();
  await expect(page).toHaveURL(`${config.origins.shell}/ar/`);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

// workers.dev answers plain http too. Browsers never ask it: the whole .dev domain is on the list
// of https-only names that they carry.
for (const origin of own) {
  test(`a browser reaches ${origin} over https only @smoke`, async ({ page, browserName }) => {
    // Safari carries the list, but the WebKit that Playwright builds for Windows does not.
    test.skip(browserName === 'webkit', 'no list of https-only names in this WebKit build');
    const response = await page.goto(`${origin.replace(/^https:/, 'http:')}/robots.txt`);
    expect(response?.url()).toBe(`${origin}/robots.txt`);
    expect(page.url()).toBe(`${origin}/robots.txt`);
  });
}
