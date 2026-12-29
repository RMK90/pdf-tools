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
