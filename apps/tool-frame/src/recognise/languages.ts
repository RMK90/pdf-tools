import type { Locale } from '@pdf-tools/i18n/words';

export type RecogniserLanguage = Locale;

/** What Tesseract calls each language of the site. Its data is one file a language. */
export const tesseractCodes = {
  en: 'eng',
  ar: 'ara',
  es: 'spa',
  de: 'deu',
  it: 'ita',
  fr: 'fra',
  pt: 'por',
} as const satisfies Record<Locale, string>;

/**
 * The language whose data reads the numbers of an Arabic page once more ("numbers.ts"): one that the visitor
 * chose beside Arabic, or else the smallest. No language in Latin letters needs this.
 */
export function languageForNumbers(
  languages: readonly RecogniserLanguage[],
): RecogniserLanguage | undefined {
  if (!languages.includes('ar')) return undefined;
  return languages.find((language) => language !== 'ar') ?? 'fr';
}
