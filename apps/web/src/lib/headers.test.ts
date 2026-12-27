import { loadSiteConfig } from '@pdf-tools/config';
import { exampleProduction } from '@pdf-tools/config/example';
import { expect, test } from 'vitest';
import { headersFile, redirectsFile, shellPolicy } from './headers.ts';

const config = loadSiteConfig({ TOOL_ORIGIN: 'https://tool.example' });

/** The names of these files change with their content, so a browser never has to ask again. */
const ASSETS = '\n/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n';
/** Google found this file. It has to be published, but nobody looks for it. */
const NOTICES = '\n/THIRD_PARTY_NOTICES.txt\n  X-Robots-Tag: noindex\n';

test('allows scripts of this site, frames of the tool, and saving its results', () => {
  expect(shellPolicy(config)).toBe(
    "script-src 'self'; frame-src https://tool.example blob:; object-src 'none'; base-uri 'self'",
  );
});

test('with ads, trusts our starting script by its hash, and what that loads', () => {
  const ads = loadSiteConfig({ TOOL_ORIGIN: 'https://tool.example', FEATURE_ADS: 'true' });
  expect(shellPolicy(ads, ['sha256-a=', 'sha256-b='])).toBe(
    "script-src 'sha256-a=' 'sha256-b=' 'unsafe-inline' 'unsafe-eval' 'strict-dynamic' https: http:; frame-src https://tool.example blob: https:; object-src 'none'; base-uri 'none'",
  );
  // Without a hash, "unsafe-inline" would count, and every script could run.
  expect(() => shellPolicy(ads)).toThrow(/hash/);
});

test('tells search engines to stay away from staging, on every response', () => {
  const staging = loadSiteConfig({
    SITE_ENV: 'staging',
    SHELL_ORIGIN: 'https://shell.example',
    TOOL_ORIGIN: 'https://tool.example',
  });
  expect(headersFile(staging)).toBe(
    `/*\n  Content-Security-Policy: ${shellPolicy(staging)}\n  X-Content-Type-Options: nosniff\n  X-Robots-Tag: noindex, nofollow\n${ASSETS}`,
  );
});

test('writes them for every page, for static hosting', () => {
  expect(headersFile(config)).toBe(
    `/*\n  Content-Security-Policy: ${shellPolicy(config)}\n  X-Content-Type-Options: nosniff\n${ASSETS}${NOTICES}`,
  );
});

test('production also tells browsers to stay on https', () => {
  const production = loadSiteConfig(exampleProduction);
  expect(headersFile(production)).toContain('\n  Strict-Transport-Security: max-age=31536000\n');
  // Only the notices are kept out of search, not the pages.
  expect(headersFile(production).split('X-Robots-Tag')).toHaveLength(2);
  expect(headersFile(production)).toContain(NOTICES);
});

test('sends the root to the default locale with a redirect of the server', () => {
  expect(redirectsFile({ defaultLocale: 'ar' })).toBe('/ /ar/ 302\n');
});
