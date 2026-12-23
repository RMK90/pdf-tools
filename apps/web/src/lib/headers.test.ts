import { loadSiteConfig } from '@pdf-tools/config';
import { exampleProduction } from '@pdf-tools/config/example';
import { expect, test } from 'vitest';
import { headersFile, redirectsFile, shellPolicy } from './headers.ts';

const config = loadSiteConfig({ TOOL_ORIGIN: 'https://tool.example' });

/** The names of these files change with their content, so a browser never has to ask again. */
const ASSETS = '\n/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n';

test('allows scripts of this site, frames of the tool, and saving its results', () => {
  expect(shellPolicy(config)).toBe(
    "script-src 'self'; frame-src https://tool.example blob:; object-src 'none'; base-uri 'self'",
  );
});

test('adds the hosts on the list, each where it belongs', () => {
  const policy = shellPolicy({
    ...config,
    thirdParty: { scriptOrigins: ['https://a.example'], frameOrigins: ['https://b.example'] },
  });
  expect(policy).toContain("script-src 'self' https://a.example;");
  expect(policy).toContain('frame-src https://tool.example blob: https://b.example;');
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
    `/*\n  Content-Security-Policy: ${shellPolicy(config)}\n  X-Content-Type-Options: nosniff\n${ASSETS}`,
  );
});

test('production also tells browsers to stay on https', () => {
  const production = loadSiteConfig(exampleProduction);
  expect(headersFile(production)).toContain('\n  Strict-Transport-Security: max-age=31536000\n');
  expect(headersFile(production)).not.toContain('X-Robots-Tag');
});

test('sends the root to the default locale with a redirect of the server', () => {
  expect(redirectsFile({ defaultLocale: 'ar' })).toBe('/ /ar/ 302\n');
});
