import { expect, test } from '@playwright/test';
import { isInjectedLocally } from './no-network.ts';
import { config, samplePages } from './site.ts';

/** Without ads, pages allow scripts and frames of this site only. With ads: e2e/ads-on.spec.ts. */

for (const { path } of samplePages) {
  test(`${path} sends the policy @cross`, async ({ request }) => {
    const headers = (await request.get(path)).headers();
    expect(headers['content-security-policy']?.split('; ')).toEqual([
      "script-src 'self'",
      `frame-src ${config.origins.tool} blob:`,
      "object-src 'none'",
      "base-uri 'self'",
    ]);
  });

  test(`${path} blocks scripts and frames from hosts that are not on the list @cross`, async ({
    page,
  }) => {
    const requested: string[] = [];
    await page.context().route('https://ads.example/**', async (route) => {
      requested.push(route.request().url());
      await route.fulfill({ contentType: 'text/javascript', body: 'window.hijacked = true;' });
    });
    await page.goto(path);
    const blocked = await page.evaluate(async () => {
      const violation = (add: () => void) =>
        new Promise<string>((resolve) => {
          document.addEventListener(
            'securitypolicyviolation',
            (event) => {
              resolve(event.effectiveDirective);
            },
            { once: true },
          );
          add();
        });
      const append = (name: 'script' | 'iframe', src: string) => () => {
        document.body.append(Object.assign(document.createElement(name), { src }));
      };
      return [
        await violation(append('script', 'https://ads.example/tag.js')),
        await violation(append('iframe', 'https://ads.example/ad.html')),
        await violation(() => {
          const script = document.createElement('script');
          script.textContent = 'window.hijacked = true;';
          document.body.append(script);
        }),
        'hijacked' in window,
      ];
    });
    expect(blocked).toEqual(['script-src-elem', 'frame-src', 'script-src-elem', false]);
    expect(requested).toEqual([]);
  });
}

test('nothing on a page asks another site for anything @cross', async ({ page }) => {
  const origins = new Set<string>();
  page.on('request', (request) => origins.add(new URL(request.url()).origin));
  for (const { path } of samplePages) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
  const own = [config.origins.shell, config.origins.tool];
  const others = [...origins].filter((origin) => !own.includes(origin));
  expect(others.filter((origin) => !isInjectedLocally(origin))).toEqual([]);
});
