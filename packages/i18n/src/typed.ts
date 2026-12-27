import type { Locale } from './locales.ts';

/** "last", in the words people type into a field of pages. All count on every page. */
const last: Readonly<Record<Locale, readonly string[]>> = {
  en: ['last'],
  ar: ['الأخيرة', 'الاخيرة', 'الأخير', 'الاخير', 'آخر', 'اخر'],
  es: ['última', 'ultima', 'último', 'ultimo'],
  it: ['ultima', 'ultimo'],
  fr: ['dernière', 'derniere', 'dernier'],
};
const known = new Set(Object.values(last).flat());

export const isLastPage = (text: string): boolean => known.has(text.toLowerCase());
