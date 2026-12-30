import { expect, test } from 'vitest';
import { locales, type Locale } from '../locales.ts';
import { toolContent } from './index.ts';

/** Verdicts on a password. A page says which programs open it, and leaves out what is good or bad. */
const verdicts: Readonly<Record<Locale, RegExp>> = {
  en: /\b(weak|strong|crack|unbreak)/i,
  ar: /ضعيف|قوي|كسر|اختراق/,
  es: /débil|fuerte|descifr|romper/i,
  pt: /frac[ao]|forte|quebr/i,
  fr: /faible|(?<!\p{L})forte?s?(?!\p{L})|cass(?:er|é)/iu,
  de: /schwach|schwäch|stark|knack/i,
  it: /debol|(?<!\p{L})fort[ei](?!\p{L})|viola|craccar/iu,
};

const written = (['zip', 'unzip'] as const).flatMap((id) =>
  (Object.keys(locales) as Locale[])
    .filter((locale) => toolContent[id]?.only?.includes(locale) ?? true)
    .map((locale) => [id, locale] as const),
);

test.each(written)('%s, %s: no word judges a password', (id, locale) => {
  const { page, labels, name, summary, keywords } = toolContent[id] ?? {};
  const texts = [page, labels, name, summary, keywords].map((one) => one?.[locale]);
  const all = JSON.stringify(texts);
  expect(all.length).toBeGreaterThan(2000);
  expect(all.match(verdicts[locale])).toBeNull();
});
