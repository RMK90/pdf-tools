import { legalLocales, locales, type LegalLocale, type Locale } from '../locales.ts';
import { checkLegal } from './check.ts';
import { about as aboutPage, aboutWithAds } from './about/index.ts';
import { privacyWithAds } from './privacy-with-ads.ts';
import { privacy as privacyPage } from './privacy.ts';
import { terms as termsPage } from './terms.ts';
import type { LegalContent } from './types.ts';

export type LegalId = 'privacy' | 'terms' | 'about';
type Pages = Readonly<
  Record<'privacy' | 'terms', LegalContent<LegalLocale>> & Record<'about', LegalContent<Locale>>
>;

export const legalContent: Pages = {
  privacy: privacyPage,
  terms: termsPage,
  about: aboutPage,
};
/** The same, for a site that shows ads. The build chooses by the flag. */
export const legalContentWithAds: Pages = {
  privacy: privacyWithAds,
  terms: termsPage,
  about: aboutWithAds,
};

/** What is wrong with these pages, with and without ads. Each is complete in the languages it has. */
export const legalProblems = (): string[] =>
  [legalContent, legalContentWithAds].flatMap(({ privacy, terms, about }) => [
    ...checkLegal({ privacy, terms }, legalLocales),
    ...checkLegal({ about }, Object.keys(locales)),
  ]);
