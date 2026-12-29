import { describe, expect, it } from 'vitest';
import { asSeen } from './layer.ts';

const seen = (text: string) => Array.from(text).reverse().join('');

describe('asSeen', () => {
  it('gives an Arabic word from the left, a number and a Latin word as they are', () => {
    expect(asSeen('كتاب')).toBe(seen('كتاب'));
    expect(asSeen('2014')).toBe('2014');
    expect(asSeen('٢٠١٤')).toBe('٢٠١٤');
    expect(asSeen('15/06/2026')).toBe('15/06/2026');
    expect(asSeen('Finance')).toBe('Finance');
  });
  it('keeps the number inside of an Arabic word in order', () => {
    expect(asSeen('و2019،')).toBe('،2019و');
  });
});
