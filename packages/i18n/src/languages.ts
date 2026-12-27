import type { Locale } from './locales.ts';

/**
 * The languages of a site in the words of one of them, its own first: "English and Arabic". In the
 * middle of a sentence, so without a capital where the language writes none.
 */
export function languageList(locale: Locale, offered: readonly Locale[]): string {
  const names = new Intl.DisplayNames(locale, { type: 'language' });
  const all = [locale, ...offered.filter((other) => other !== locale)];
  return new Intl.ListFormat(locale).format(all.map((one) => names.of(one) ?? one));
}

/** For the start of a line. Languages without capitals are left as they are. */
export const capitalised = (locale: Locale, text: string): string =>
  text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

/** More would not fit into the description of a page. */
const MOST_NAMED = 3;

/** For the description of the site: each language by name, or how many there are. */
export const languagesOrCount = (
  locale: Locale,
  offered: readonly Locale[],
  counted: (count: number) => string,
): string =>
  offered.length > MOST_NAMED ? counted(offered.length) : languageList(locale, offered);
