import { loadSiteConfig } from '@pdf-tools/config';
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
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Origin-Agent-Cluster': '?1',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  });
  expect(documentHeaders(origins)['Permissions-Policy']).toMatch(/camera=\(\).*microphone=\(\)/);
  expect(assetHeaders).toEqual({ 'Cross-Origin-Resource-Policy': 'same-origin' });
});

test('writes them for static hosting', () => {
  const file = headersFile(origins);
  expect(file).toMatch(/^\/\*\n {2}Content-Security-Policy: default-src 'none'; /);
  expect(file).toMatch(/\n\/assets\/\*\n {2}Cross-Origin-Resource-Policy: same-origin\n$/);
});
