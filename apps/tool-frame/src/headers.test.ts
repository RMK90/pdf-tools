import { loadSiteConfig } from '@pdf-tools/config';
import { exampleProduction } from '@pdf-tools/config/example';
import { expect, test } from 'vitest';
import { assetHeaders, documentHeaders, headersFile } from './headers.ts';

const { origins } = loadSiteConfig({
  SHELL_ORIGIN: 'https://shell.example',
  TOOL_ORIGIN: 'https://tool.example',
  API_ORIGIN: 'https://api.example',
});

test('the policy allows only what the tool origin needs', () => {
  const policy = documentHeaders(origins)['Content-Security-Policy'];
  expect(policy?.split('; ')).toEqual([
    "default-src 'none'",
    "script-src 'self' 'wasm-unsafe-eval'",
    "worker-src 'self' blob:",
    "style-src 'self'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self' https://api.example",
    'frame-ancestors https://shell.example',
    "base-uri 'none'",
    "form-action 'none'",
  ]);
});

test('sends the other isolation headers', () => {
  expect(documentHeaders(origins)).toMatchObject({
    'Origin-Agent-Cluster': '?1',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  });
  expect(documentHeaders(origins)['Permissions-Policy']).toMatch(/camera=\(\).*microphone=\(\)/);
  expect(assetHeaders).toEqual({
    'Cross-Origin-Resource-Policy': 'same-origin',
    // Their names change with their content, so a browser never has to ask again.
    'Cache-Control': 'public, max-age=31536000, immutable',
  });
});

test('without a server for jobs, the tool connects to its own origin only', () => {
  const policy = documentHeaders({ ...origins, api: undefined })['Content-Security-Policy'];
  expect(policy).toContain("; connect-src 'self'; ");
});

test('tells search engines to stay away from staging, on every response', () => {
  const staging = loadSiteConfig({
    SITE_ENV: 'staging',
    SHELL_ORIGIN: 'https://shell.example',
    TOOL_ORIGIN: 'https://tool.example',
  });
  const [all] = headersFile(staging).split('\n\n');
  expect(all).toMatch(/^\/\*\n/);
  expect(all).toContain('\n  X-Robots-Tag: noindex, nofollow');
  expect(headersFile(loadSiteConfig({}))).not.toContain('X-Robots-Tag');
});

test('production also tells browsers to stay on https', () => {
  const production = loadSiteConfig(exampleProduction);
  const [all] = headersFile(production).split('\n\n');
  expect(all).toContain('\n  Strict-Transport-Security: max-age=31536000');
  expect(all).not.toContain('X-Robots-Tag');
});

test('writes them for static hosting', () => {
  const file = headersFile({ origins, siteEnv: 'development' });
  expect(file).toMatch(/^\/\*\n {2}Content-Security-Policy: default-src 'none'; /);
  expect(file).toMatch(
    /\n\/assets\/\*\n {2}Cross-Origin-Resource-Policy: same-origin\n {2}Cache-Control: public, max-age=31536000, immutable\n$/,
  );
});
