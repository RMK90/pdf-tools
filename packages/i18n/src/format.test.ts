import { describe, expect, test } from 'vitest';
import { formatMessage } from './format.ts';

describe('formatMessage', () => {
  test('returns plain text unchanged', () => {
    expect(formatMessage('en', 'Hello')).toBe('Hello');
  });

  test('fills named placeholders, each as often as it appears', () => {
    expect(formatMessage('en', '{a} and {b}, {a}', { a: 'x', b: 'y' })).toBe('x and y, x');
  });

  test('does not treat inserted text as a template', () => {
    expect(formatMessage('en', '{a}{b}', { a: '{b}', b: 'y' })).toBe('{b}y');
  });

  test('throws when a value is missing', () => {
    expect(() => formatMessage('en', '{a}', {})).toThrow(/"a"/);
  });

  test('picks English plural forms', () => {
    const message = { one: '{count} step', other: '{count} steps' };
    expect(formatMessage('en', message, { count: 1 })).toBe('1 step');
    expect(formatMessage('en', message, { count: 0 })).toBe('0 steps');
  });

  test.each([
    [0, 'zero'],
    [1, 'one'],
    [2, 'two'],
    [3, 'few'],
    [10, 'few'],
    [11, 'many'],
    [99, 'many'],
    [100, 'other'],
    [103, 'few'],
  ])('picks the Arabic plural form for %i', (count, expected) => {
    const message = {
      zero: 'zero',
      one: 'one',
      two: 'two',
      few: 'few',
      many: 'many',
      other: 'other',
    };
    expect(formatMessage('ar', message, { count })).toBe(expected);
  });

  test('uses Western digits in Arabic', () => {
    expect(formatMessage('ar', '{count}', { count: 1234 })).toMatch(/^1\D?234$/);
  });

  test('throws when a plural message has no count', () => {
    expect(() => formatMessage('en', { one: 'a', other: 'b' }, {})).toThrow(/count/);
  });
});
