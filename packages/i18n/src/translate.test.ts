import { expect, test } from 'vitest';
import { createTranslator } from './translate.ts';

test('translates with the catalogue of the locale', () => {
  expect(createTranslator('en')('nav.language')).toBe('Language');
  expect(createTranslator('ar')('nav.language')).toBe('اللغة');
  expect(createTranslator('ar')('tool.howTo', { count: 2 })).toBe('طريقة الاستخدام في خطوتين');
});

// "pnpm typecheck" fails if one of these calls stops being an error.
test('call sites are type-checked', () => {
  const t = createTranslator('en');
  // @ts-expect-error unknown key
  expect(() => t('nav.unknown')).toThrow();
  // @ts-expect-error missing values
  expect(() => t('footer.source')).toThrow();
  // @ts-expect-error wrong placeholder name
  expect(() => t('footer.source', { version: 'x' })).toThrow();
  // @ts-expect-error count must be a number
  expect(() => t('tool.howTo', { count: '2' })).toThrow();
});
