import { expect, test } from 'vitest';
import { catalogues, createTranslator, isLocale, locales, type Locale } from './index.ts';

test('translates with the catalogue of the locale', () => {
  expect(createTranslator('en')('nav.language')).toBe('Language');
  expect(createTranslator('ar')('nav.language')).toBe('اللغة');
  expect(createTranslator('ar')('files.pages', { count: 2 })).toBe('صفحتان');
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
  expect(() => t('files.pages', { count: '2' })).toThrow();
});

test('on a touch screen, every message that says "click" says "tap"', () => {
  const clicks: Readonly<Record<Locale, RegExp>> = {
    en: /\bclick/i,
    ar: /انقر|النقر/,
    es: /\bclic\b/i,
    de: /klick/i,
    it: /\bclic\b/i,
    fr: /\bcli(?:c|qu\p{L}+)\b/iu,
    pt: /\bcli(?:que|car)\b/i,
  };
  for (const locale of Object.keys(locales).filter(isLocale)) {
    const entries = Object.entries(catalogues[locale]).map(
      ([key, message]) => [key, JSON.stringify(message)] as const,
    );
    const texts = new Map(entries);
    for (const [key, text] of entries) {
      if (key.endsWith('.tap')) expect(text, key).not.toMatch(clicks[locale]);
      else if (clicks[locale].test(text)) expect([...texts.keys()]).toContain(`${key}.tap`);
    }
  }
  expect(createTranslator('en')('first.add-text')).toContain('Click');
  expect(createTranslator('en', { isTouch: true })('first.add-text')).toContain('Tap');
  expect(createTranslator('ar', { isTouch: true })('nav.language')).toBe('اللغة');
});
