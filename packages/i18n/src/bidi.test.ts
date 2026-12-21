import { describe, expect, test } from 'vitest';
import { createPartsTranslator, isolate } from './index.ts';

describe('isolate', () => {
  test('wraps a value in a first-strong isolate', () => {
    expect(isolate('report (1).pdf')).toBe('\u2068report (1).pdf\u2069');
  });

  test('keeps an unbalanced control in the value from reaching the text around it', () => {
    // A file name can contain these. An extra PDI would close our isolate early.
    expect(isolate('a\u2069\u202Eb\u2066c\u200F')).toBe('\u2068abc\u200F\u2069');
  });
});

describe('createPartsTranslator', () => {
  test('separates inserted values from the text of the message', () => {
    expect(createPartsTranslator('en')('footer.source', { revision: 'c8efb8d' })).toEqual([
      { type: 'text', text: 'Source code (version ' },
      { type: 'value', text: 'c8efb8d' },
      { type: 'text', text: ')' },
    ]);
  });

  test('uses the plural form of the locale', () => {
    expect(createPartsTranslator('ar')('tool.howTo', { count: 3 })).toEqual([
      { type: 'text', text: 'طريقة الاستخدام في ' },
      { type: 'value', text: '3' },
      { type: 'text', text: ' خطوات' },
    ]);
  });
});
