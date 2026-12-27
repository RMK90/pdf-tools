import type { Locale } from '../../locales.ts';
import { typeset } from '../../typeset-french.ts';
import { ar } from './ar.ts';
import { de } from './de.ts';
import { en } from './en.ts';
import { es } from './es.ts';
import { fr } from './fr.ts';
import { it } from './it.ts';
import { pt } from './pt.ts';
import type { IdPhotoWords } from './types.ts';

/** The words for ID photos, in the tool and in the tables of its pages. */
export const idPhotoWords: Readonly<Record<Locale, IdPhotoWords>> = {
  en,
  ar,
  es,
  de,
  it,
  fr: typeset(fr),
  pt,
};
