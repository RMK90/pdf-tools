import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type APIResponse } from '@playwright/test';
import { headersFor, parseHeadersFile } from '../scripts/static-server/headers.ts';
import { stagingTargets } from '../scripts/deploy/targets.ts';

const FOLDER = 'dist-staging';
const sites = (['shell', 'tool'] as const).map((site) => {
  const { origin, folder } = stagingTargets[site];
  const root = path.resolve(folder(FOLDER));
  return {
    site,
    origin,
    root,
    rules: parseHeadersFile(readFileSync(path.join(root, '_headers'), 'utf8')),
  };
});

/** Every file that is uploaded and served, by the path a browser asks for. */
function servedFiles(root: string): { file: string; url: string }[] {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('_'))
    .map((entry) => {
      const file = path
        .relative(root, path.join(entry.parentPath, entry.name))
        .replaceAll('\\', '/');
      return { file, url: `/${file.replace(/(^|\/)index\.html$/, '$1')}` };
    });
}

/** Asks as a browser does, accepting compressed answers. */
const headers = { 'accept-encoding': 'br, gzip', 'user-agent': 'Mozilla/5.0 (staging check)' };

function expectHeaders(response: APIResponse, expected: Record<string, string>): void {
  const actual = response.headers();
  for (const [name, value] of Object.entries(expected)) expect.soft(actual[name], name).toBe(value);
  // Nothing on any host may give the browser something to remember about the person.
  expect.soft(actual['set-cookie'], 'set-cookie').toBeUndefined();
}

for (const { site, origin, root, rules } of sites) {
  test.describe(`${site} at ${origin}`, () => {
    test('serves every file byte for byte as built, with all of its headers', async ({
      request,
    }) => {
      const files = servedFiles(root);
      expect(files.length).toBeGreaterThan(5);
      for (const { file, url } of files) {
        const response = await request.get(origin + encodeURI(url), { headers, maxRedirects: 0 });
        expect.soft(response.status(), url).toBe(200);
        // The body arrives decompressed. Any added script or rewritten address would show here.
        const same = Buffer.compare(await response.body(), readFileSync(path.join(root, file)));
        expect.soft(same, `${url} differs from the build`).toBe(0);
        expectHeaders(response, headersFor(rules, decodeURI(url)));
      }
    });

    test('answers an unknown address with a real 404 and the same headers', async ({ request }) => {
      const response = await request.get(`${origin}/no-such-page/`, { headers });
      expect(response.status()).toBe(404);
      expectHeaders(response, headersFor(rules, '/no-such-page/'));
    });

    test('keeps search engines out', async ({ request }) => {
      const robots = await request.get(`${origin}/robots.txt`, { headers });
      expect(await robots.text()).toBe('User-agent: *\nDisallow: /\n');
      expect(robots.headers()['x-robots-tag']).toBe('noindex, nofollow');
      expect((await request.get(`${origin}/sitemap.xml`, { headers })).status()).toBe(404);
    });

    test('is reached over https only', async ({ request }) => {
      const insecure = origin.replace(/^https:/, 'http:');
      const response = await request
        .get(`${insecure}/`, { headers, maxRedirects: 0 })
        .catch(() => undefined);
      // Either nothing answers, or the answer sends the browser to https.
      if (response !== undefined) {
        expect([301, 302, 307, 308]).toContain(response.status());
        expect(response.headers().location).toMatch(/^https:\/\//);
      }
    });
  });
}

test('the shell redirects its root on the server, with its headers', async ({ request }) => {
  const { origin, rules } = sites[0] ?? { origin: '', rules: [] };
  const response = await request.get(`${origin}/`, { headers, maxRedirects: 0 });
  expect(response.status()).toBe(302);
  expect(response.headers().location).toMatch(/\/en\/$/);
  expectHeaders(response, headersFor(rules, '/'));
});

test('Arabic addresses resolve on both sites', async ({ request }) => {
  for (const { origin } of sites) {
    const response = await request.get(`${origin}/ar/${encodeURIComponent('دمج-ملفات-pdf')}/`, {
      headers,
    });
    expect(response.status(), origin).toBe(200);
    expect(await response.text()).toContain('lang="ar"');
  }
});
