import { loadSiteConfig } from '@pdf-tools/config';
import { expect, test } from 'vitest';
import { checkBuild, type BuiltFiles } from './check-build.ts';

const config = loadSiteConfig({
  SITE_ENV: 'staging',
  SHELL_ORIGIN: 'https://shell.example',
  TOOL_ORIGIN: 'https://tool.example',
});

const shell = (): Map<string, string> =>
  new Map([
    [
      '_headers',
      '/*\n  Content-Security-Policy: frame-src https://tool.example blob:\n  X-Robots-Tag: noindex, nofollow\n',
    ],
    ['_redirects', '/ /en/ 302\n'],
    ['robots.txt', 'User-agent: *\nDisallow: /\n'],
    ['THIRD_PARTY_NOTICES.txt', 'Notices'],
    ['en/index.html', '<a href="https://tool.example/en/merge-pdf/">'],
  ]);
const tool = (): Map<string, string> =>
  new Map([
    [
      '_headers',
      '/*\n  Content-Security-Policy: frame-ancestors https://shell.example\n  X-Robots-Tag: noindex, nofollow\n',
    ],
    ['robots.txt', 'User-agent: *\nDisallow: /\n'],
    ['THIRD_PARTY_NOTICES.txt', 'Notices'],
    ['assets/index.js', 'postMessage(n,`https://shell.example`)'],
  ]);

const check = (site: 'shell' | 'tool', files: BuiltFiles) => checkBuild(site, files, config);

test('accepts complete builds', () => {
  expect(check('shell', shell())).toEqual([]);
  expect(check('tool', tool())).toEqual([]);
});

test.each([
  'http://localhost:4321',
  'https://localhost',
  '//127.0.0.1:8080',
  'http://[::1]:4322',
  'http://0.0.0.0',
])('refuses a file that still points to this computer: %s', (origin) => {
  const files = tool();
  files.set('assets/index.js', `fetch("${origin}/x")`);
  expect(check('tool', files)).toEqual([`assets/index.js names ${origin}`]);
});

test.each([
  ['_headers', 'shell', 'is missing'],
  ['_redirects', 'shell', 'is missing'],
  ['THIRD_PARTY_NOTICES.txt', 'tool', 'is missing'],
  ['robots.txt', 'tool', 'is missing'],
] as const)('refuses a build without %s', (name, site, problem) => {
  const files = site === 'shell' ? shell() : tool();
  files.delete(name);
  expect(check(site, files)).toContain(`${name} ${problem}`);
});

test('refuses headers that name other origins than the ones of the build', () => {
  const files = tool();
  files.set(
    '_headers',
    '/*\n  Content-Security-Policy: frame-ancestors https://other.example\n  X-Robots-Tag: noindex, nofollow\n',
  );
  expect(check('tool', files)).toEqual([
    '_headers does not let https://shell.example embed the tool',
  ]);
});

test('refuses staging builds that invite search engines', () => {
  const files = shell();
  files.set('robots.txt', 'User-agent: *\nAllow: /\n');
  files.set('sitemap.xml', '<urlset/>');
  files.set('_headers', '/*\n  Content-Security-Policy: frame-src https://tool.example blob:\n');
  expect(check('shell', files)).toEqual([
    '_headers does not keep search engines away',
    'robots.txt does not keep search engines away',
    'sitemap.xml must not exist in staging',
  ]);
});
