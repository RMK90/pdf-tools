import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type APIResponse } from '@playwright/test';
import { headersFor, parseHeadersFile } from '../scripts/static-server/headers.ts';
import { nearestNotFound } from '../scripts/static-server/not-found.ts';
import { liveSites } from '../scripts/deploy/targets.ts';

const { targets, folder: FOLDER, env } = liveSites(process.env);
const isPublic = env.SITE_ENV === 'production';
const isSmoke = process.env.LIVE_SUITE === 'smoke';
const sites = (['shell', 'tool'] as const).map((site) => {
  const { origin, folder } = targets[site];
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
  return (
    readdirSync(root, { recursive: true, withFileTypes: true })
      // The pages for unknown addresses are checked there.
      .filter(({ name }) => !name.startsWith('_') && name !== '404.html')
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const file = path
          .relative(root, path.join(entry.parentPath, entry.name))
          .replaceAll('\\', '/');
        return { file, url: `/${file.replace(/(^|\/)index\.html$/, '$1')}` };
      })
  );
}

/** Every page, and the first file of each other kind, by the ending of its name. */
function pagesAndSample(files: ReturnType<typeof servedFiles>) {
  const isPage = ({ file }: { file: string }) => file.endsWith('.html');
  const others = files.filter((one) => !isPage(one));
  const byKind = new Map(others.map((one) => [path.extname(one.file), one]));
  return [...files.filter(isPage), ...byKind.values()];
}

async function eightAtATime<Item>(items: readonly Item[], work: (item: Item) => Promise<void>) {
  const left = [...items];
  const line = async () => {
    for (let item = left.shift(); item !== undefined; item = left.shift()) await work(item);
  };
  await Promise.all(Array.from({ length: 8 }, line));
}

/** Asks as a browser does, accepting compressed answers. */
const headers = { 'accept-encoding': 'br, gzip', 'user-agent': 'Mozilla/5.0 (live check)' };

function expectHeaders(response: APIResponse, expected: Record<string, string>): void {
  const actual = response.headers();
  for (const [name, value] of Object.entries(expected)) expect.soft(actual[name], name).toBe(value);
  // Nothing on any host may give the browser something to remember about the person.
  expect.soft(actual['set-cookie'], 'set-cookie').toBeUndefined();
}

for (const { site, origin, root, rules } of sites) {
  test.describe(`${site} at ${origin}`, () => {
    // After a deployment every page, and one file of each other kind. Once a week every file.
    test(`serves ${isSmoke ? 'its pages and a sample' : 'every file'} byte for byte as built, with all of its headers @smoke`, async ({
      request,
    }) => {
      test.setTimeout(180_000);
      const files = isSmoke ? pagesAndSample(servedFiles(root)) : servedFiles(root);
      expect(files.length).toBeGreaterThan(5);
      await eightAtATime(files, async ({ file, url }) => {
        const response = await request.get(origin + encodeURI(url), { headers, maxRedirects: 0 });
        expect.soft(response.status(), url).toBe(200);
        // The body arrives decompressed. Any added script or rewritten address would show here.
        const same = Buffer.compare(await response.body(), readFileSync(path.join(root, file)));
        expect.soft(same, `${url} differs from the build`).toBe(0);
        expectHeaders(response, headersFor(rules, decodeURI(url)));
      });
    });

    test('answers an unknown address with a real 404 and the same headers @smoke', async ({
      request,
    }) => {
      for (const address of ['/no-such-page/', '/en/no-such-page/', '/ar/no-such-page']) {
        const response = await request.get(origin + address, { headers });
        expect(response.status(), address).toBe(404);
        expectHeaders(response, headersFor(rules, address));
        // The shell answers with the page in the language of the address, the tool with nothing.
        const page = nearestNotFound(root, address);
        expect(page !== undefined, address).toBe(site === 'shell');
        const expected = page === undefined ? Buffer.alloc(0) : readFileSync(page);
        expect(Buffer.compare(await response.body(), expected), address).toBe(0);
      }
    });

    test('sends plain http to https @smoke', async ({ request }) => {
      // workers.dev has no setting for this, see "Known issues" in PROJECT_STATE.md.
      test.skip(!isPublic, 'only the public site has a zone with settings of its own');
      const response = await request.get(`${origin.replace(/^https:/, 'http:')}/en/`, {
        headers,
        maxRedirects: 0,
      });
      expect([301, 308]).toContain(response.status());
      expect(response.headers().location).toBe(`${origin}/en/`);
      const secure = await request.get(`${origin}/robots.txt`, { headers });
      expect(secure.headers()['strict-transport-security']).toBe('max-age=31536000');
    });

    test('lets search engines in @smoke', async ({ request }) => {
      test.skip(!isPublic, 'staging keeps them out');
      const page = await request.get(`${origin}/en/`, { headers });
      expect(page.headers()).not.toHaveProperty('x-robots-tag');
      if (site === 'tool') return;
      const robots = await request.get(`${origin}/robots.txt`, { headers });
      expect(await robots.text()).toContain(`Allow: /\n\nSitemap: ${origin}/sitemap.xml`);
      const sitemap = await request.get(`${origin}/sitemap.xml`, { headers });
      expect(sitemap.status()).toBe(200);
      // Each address in it is one of the pages that the test above asks for.
      const listed = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
        ([, address = '']) => decodeURI(new URL(address).pathname),
      );
      expect(listed.length).toBeGreaterThan(5);
      const served = new Set(servedFiles(root).map(({ url }) => url));
      expect(listed.filter((address) => !served.has(address))).toEqual([]);
    });

    test('keeps search engines out @smoke', async ({ request }) => {
      test.skip(isPublic, 'the public site lets them in');
      const robots = await request.get(`${origin}/robots.txt`, { headers });
      expect(await robots.text()).toBe('User-agent: *\nDisallow: /\n');
      expect(robots.headers()['x-robots-tag']).toBe('noindex, nofollow');
      expect((await request.get(`${origin}/sitemap.xml`, { headers })).status()).toBe(404);
    });
  });
}

test('ads.txt is plain text on the shell, and not on the tool origin @smoke', async ({
  request,
}) => {
  const [shell, tool] = sites.map(({ origin }) => `${origin}/ads.txt`);
  const response = await request.get(shell ?? '', { headers, maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toMatch(/^text\/plain/);
  expect(await response.text()).toBe(
    'google.com, pub-8148155136735662, DIRECT, f08c47fec0942fa0\n',
  );
  expect((await request.get(tool ?? '', { headers })).status()).toBe(404);
});

test('the shell redirects its root on the server, with its headers @smoke', async ({ request }) => {
  const { origin, rules } = sites[0] ?? { origin: '', rules: [] };
  const response = await request.get(`${origin}/`, { headers, maxRedirects: 0 });
  expect(response.status()).toBe(302);
  expect(response.headers().location).toMatch(/\/en\/$/);
  expectHeaders(response, headersFor(rules, '/'));
});

test('Arabic addresses resolve on both sites @smoke', async ({ request }) => {
  // The shell serves the page, the tool origin the frame document at the same path (D-034).
  const slug = 'دمج-ملفات-pdf';
  for (const { origin, root } of sites) {
    const response = await request.get(`${origin}/ar/${encodeURIComponent(slug)}/`, { headers });
    expect(response.status(), origin).toBe(200);
    const built = readFileSync(path.join(root, 'ar', slug, 'index.html'));
    expect(Buffer.compare(await response.body(), built), origin).toBe(0);
  }
});
