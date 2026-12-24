import type { Locale } from '../locales.ts';
import { privacyWithAds } from './privacy-with-ads.ts';
import { privacy } from './privacy.ts';
import { terms } from './terms.ts';
import type { LegalContent } from './types.ts';

export type LegalId = 'privacy' | 'terms';
export const legalContent: Readonly<Record<LegalId, LegalContent<Locale>>> = { privacy, terms };
/** The same, for a site that shows ads. The build chooses by the flag. */
export const legalContentWithAds: Readonly<Record<LegalId, LegalContent<Locale>>> = {
  privacy: privacyWithAds,
  terms,
};
