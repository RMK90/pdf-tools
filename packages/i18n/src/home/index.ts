import type { Locale } from '../locales.ts';
import { typeset } from '../typeset-french.ts';
import { home as ar } from './ar.ts';
import { home as de } from './de.ts';
import { home as en } from './en.ts';
import { home as es } from './es.ts';
import { home as fr } from './fr.ts';
import { home as it } from './it.ts';
import { home as pt } from './pt.ts';
import type { HomeWords } from './types.ts';

/** The words of the home page with "Open a file". A build without that page must not hold them: check-build.ts. */
export const homeWords: Readonly<Record<Locale, HomeWords>> = {
  en,
  ar,
  es,
  de,
  it,
  fr: typeset(fr),
  pt,
};
