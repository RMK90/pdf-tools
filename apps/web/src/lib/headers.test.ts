import { loadSiteConfig } from '@pdf-tools/config';
import { expect, test } from 'vitest';
import { headersFile, shellPolicy } from './headers.ts';

const config = loadSiteConfig({ TOOL_ORIGIN: 'https://tool.example' });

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

test('writes them for every page, for static hosting', () => {
  expect(headersFile(config)).toBe(
    `/*\n  Content-Security-Policy: ${shellPolicy(config)}\n  X-Content-Type-Options: nosniff\n`,
  );
});
