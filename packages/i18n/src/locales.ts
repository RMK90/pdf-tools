export interface LocaleInfo {
  /** The language's own name, for the menu of languages. */
  readonly name: string;
  readonly dir: 'ltr' | 'rtl';
  /** Locale code for Open Graph tags. */
  readonly openGraph: string;
}

/** Every language there is text for. "SITE_LOCALES" says which of them a build has. */
export const locales = {
  en: { name: 'English', dir: 'ltr', openGraph: 'en_US' },
  ar: { name: 'العربية', dir: 'rtl', openGraph: 'ar_AR' },
  es: { name: 'Español', dir: 'ltr', openGraph: 'es_ES' },
  de: { name: 'Deutsch', dir: 'ltr', openGraph: 'de_DE' },
  it: { name: 'Italiano', dir: 'ltr', openGraph: 'it_IT' },
  fr: { name: 'Français', dir: 'ltr', openGraph: 'fr_FR' },
  pt: { name: 'Português (Brasil)', dir: 'ltr', openGraph: 'pt_BR' },
} as const satisfies Record<string, LocaleInfo>;

export type Locale = keyof typeof locales;

export function isLocale(value: string): value is Locale {
  return Object.hasOwn(locales, value);
}

/**
 * The languages of the privacy page and the terms. In every other one their links lead to the English
 * pages, and a line says so (D-152): nobody here can vouch for a legal text in them.
 */
export const legalLocales = ['en', 'ar'] as const satisfies readonly Locale[];
export type LegalLocale = (typeof legalLocales)[number];

export function hasLegalPages(locale: Locale): locale is LegalLocale {
  return legalLocales.some((known) => known === locale);
}
