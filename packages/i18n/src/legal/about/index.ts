import type { Locale } from '../../locales.ts';
import type { LegalContent, LegalText } from '../types.ts';
import { ar } from './ar.ts';
import { en } from './en.ts';
import { es } from './es.ts';
import { de } from './de.ts';
import { it } from './it.ts';
import { pt } from './pt.ts';

import { fr } from './fr.ts';
type Ads = 'without' | 'withAds';
const byLocale: Readonly<Record<Locale, (ads: Ads) => LegalText>> = { en, ar, es, de, it, fr, pt };

const text = (ads: Ads) =>
  Object.fromEntries(
    Object.entries(byLocale).map(([locale, textWith]) => [locale, textWith(ads)]),
  ) as LegalContent<Locale>;

/**
 * Not a legal text. It stands with them because it is built, checked and linked alike. Unlike them, it
 * is there in every language.
 */
export const about = text('without');
export const aboutWithAds = text('withAds');
