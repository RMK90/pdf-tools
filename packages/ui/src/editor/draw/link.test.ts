import { expect, test } from 'vitest';
import { linkOf } from './link.ts';

test.each([
  ['https://example.com/a?b=c#d', 'https://example.com/a?b=c#d'],
  ['  http://example.com  ', 'http://example.com/'],
  ['example.com', 'https://example.com/'],
  ['www.example.com/menu', 'https://www.example.com/menu'],
  ['example.com:8080/x', 'https://example.com:8080/x'],
  ['mailto:ann@example.com', 'mailto:ann@example.com'],
  ['ann@example.com', 'mailto:ann@example.com'],
  [
    'https://مثال.السعودية/قائمة',
    'https://xn--mgbh0fb.xn--mgberp4a5d4ar/%D9%82%D8%A7%D8%A6%D9%85%D8%A9',
  ],
])('%s', (typed, link) => {
  expect(linkOf(typed)).toEqual({ link });
});

test.each([
  'javascript:alert(1)',
  'JavaScript:alert(1)',
  ' java\nscript:alert(1)',
  'data:text/html,hello',
  'file:///C:/secret.txt',
  'ftp://example.com',
  'tel:123456',
  'example',
  'two words',
  'https://',
  'mailto:',
  'mailto:nobody',
  '//example.com',
])('refused: %s', (typed) => {
  expect(linkOf(typed)).toEqual({ problem: 'drawNoLink' });
});

test('nothing typed is no mistake', () => {
  expect(linkOf('  ')).toEqual({});
});

test('what no longer scans is refused, counted as it is written into the code', () => {
  const start = 'https://example.com/';
  expect(linkOf(start + 'a'.repeat(213 - start.length))).toHaveProperty('link');
  expect(linkOf(start + 'a'.repeat(214 - start.length))).toEqual({ problem: 'drawLongLink' });
  expect(linkOf(start + 'م'.repeat(40))).toEqual({ problem: 'drawLongLink' });
});
