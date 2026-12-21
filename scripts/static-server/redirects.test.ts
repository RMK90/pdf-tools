import { expect, test } from 'vitest';
import { parseRedirectsFile, redirectFor } from './redirects.ts';

const rules = parseRedirectsFile('# comment\n\n/ /en/ 302\n/old /new\n');

test('finds the target and status of a path', () => {
  expect(redirectFor(rules, '/')).toEqual({ to: '/en/', status: 302 });
  expect(redirectFor(rules, '/en/')).toBeUndefined();
});

test('uses 302 when no status is given, as static hosts do', () => {
  expect(redirectFor(rules, '/old')).toEqual({ to: '/new', status: 302 });
});

test.each([['/a\n'], ['/a /b 200\n'], ['/a /b 404\n']])(
  'rejects the unsupported line %j',
  (text) => {
    expect(() => parseRedirectsFile(text)).toThrow(/line/);
  },
);
