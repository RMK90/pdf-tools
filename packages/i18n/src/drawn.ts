import { locales, type Locale } from './locales.ts';

/**
 * Words that a tool draws into a document. Its language is chosen by name and need not be that of the
 * page, so the frame has these few in every language.
 */
const count: Readonly<Record<Locale, readonly [before: string, between: string]>> = {
  en: ['Page', 'of'],
  ar: ['صفحة', 'من'],
  es: ['Página', 'de'],
  de: ['Seite', 'von'],
  it: ['Pagina', 'di'],
  fr: ['Page', 'sur'],
  pt: ['Página', 'de'],
};

/** "Page 1 of 9", also with marks such as "{page}" in place of the numbers. */
export function countLine(locale: Locale, page: number | string, pages: number | string): string {
  const [before, between] = count[locale];
  return `${before} ${String(page)} ${between} ${String(pages)}`;
}

/** Without the extensions, Persian would have its own digits and calendar (SPECS.md 4.2). */
export const longDate = (locale: Locale, date: Date): string =>
  new Intl.DateTimeFormat(`${locale}-u-ca-gregory-nu-latn`, { dateStyle: 'long' }).format(date);

/** For a document that runs this way: the language itself, or else the first that does. */
export function documentLanguage(
  dir: 'ltr' | 'rtl',
  locale: Locale,
  offered: readonly Locale[],
): Locale {
  return [locale, ...offered].find((one) => locales[one].dir === dir) ?? locale;
}

/** The names of the choice "Page 1 of 9" in each language, for the labels of an option. */
export const countChoices: Readonly<Record<`words-${Locale}`, string>> = Object.fromEntries(
  (Object.keys(locales) as Locale[]).map((locale) => [`words-${locale}`, countLine(locale, 1, 9)]),
) as Record<`words-${Locale}`, string>;

/** Every language under its own name, for the labels of an option. */
export const languageChoices: Readonly<Record<Locale, string>> = Object.fromEntries(
  Object.entries(locales).map(([locale, { name }]) => [locale, name]),
) as Record<Locale, string>;
