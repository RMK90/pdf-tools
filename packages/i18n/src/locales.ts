export interface LocaleInfo {
  /** The language's own name, for the language switcher. */
  readonly name: string;
  readonly dir: 'ltr' | 'rtl';
  /** Locale code for Open Graph tags. */
  readonly openGraph: string;
}

export const locales = {
  en: { name: 'English', dir: 'ltr', openGraph: 'en_US' },
  ar: { name: 'العربية', dir: 'rtl', openGraph: 'ar_AR' },
} as const satisfies Record<string, LocaleInfo>;

export type Locale = keyof typeof locales;

export function isLocale(value: string): value is Locale {
  return Object.hasOwn(locales, value);
}
