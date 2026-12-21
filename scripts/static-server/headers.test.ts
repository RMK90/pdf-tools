import { expect, test } from 'vitest';
import { headersFor, parseHeadersFile } from './headers.ts';

const rules = parseHeadersFile(`# comment
/*
  X-One: 1
  Content-Security-Policy: default-src 'none'; img-src blob: data:

/assets/*
  X-One: 2
  X-Two: a
`);

test('applies every rule that matches, the later one last', () => {
  expect(headersFor(rules, '/assets/app.js')).toEqual({
    'x-one': '2',
    'x-two': 'a',
    'content-security-policy': "default-src 'none'; img-src blob: data:",
  });
});

test('does not apply rules of other paths', () => {
  expect(headersFor(rules, '/')).not.toHaveProperty('x-two');
  expect(headersFor(rules, '/other/assets/app.js')).not.toHaveProperty('x-two');
});

test('matches a path without a wildcard exactly', () => {
  const exact = parseHeadersFile('/a.b\n  X: 1\n');
  expect(headersFor(exact, '/a.b')).toEqual({ x: '1' });
  expect(headersFor(exact, '/aXb')).toEqual({});
  expect(headersFor(exact, '/a.b/c')).toEqual({});
});

test.each([['  X: 1\n'], ['/a\n  no colon\n']])('rejects the malformed file %j', (text) => {
  expect(() => parseHeadersFile(text)).toThrow(/line/);
});
