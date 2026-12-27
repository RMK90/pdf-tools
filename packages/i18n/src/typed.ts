import type { Locale } from './locales.ts';

/** "last", in the words people type into a field of pages. All count on every page. */
const last: Readonly<Record<Locale, readonly string[]>> = {
  en: ['last'],
  ar: ['الأخيرة', 'الاخيرة', 'الأخير', 'الاخير', 'آخر', 'اخر'],
  es: ['última', 'ultima', 'último', 'ultimo'],
  de: ['letzte', 'letzter', 'ende'],
  it: ['ultima', 'ultimo'],
  fr: ['dernière', 'derniere', 'dernier'],
  pt: ['última', 'ultima', 'último', 'ultimo'],
};
const known = new Set(Object.values(last).flat());

export const isLastPage = (text: string): boolean => known.has(text.toLowerCase());
