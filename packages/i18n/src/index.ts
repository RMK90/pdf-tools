import { catalogues } from './catalogues.ts';
import { isLocale } from './locales.ts';
import { useCatalogue } from './translate.ts';

for (const [locale, catalogue] of Object.entries(catalogues)) {
  if (isLocale(locale)) useCatalogue(locale, catalogue);
}

export { catalogues };
export { isolate } from './bidi.ts';
export { countChoices, countLine, languageChoices, longDate } from './drawn.ts';
export { checkCatalogues, checkContent } from './check.ts';
export { toolContent } from './content/index.ts';
export { labelsFor, pageFor } from './content/more.ts';
export { idPhotoWords } from './content/id-photo/index.ts';
export type {
  IdPhotoWords,
  PhotoDocumentName,
  PhotoNoticeId,
  PhotoTableWords,
  PhotoToolWords,
} from './content/id-photo/types.ts';
export { guideContent, guideWords, hasGuides } from './guides/index.ts';
export type { GuideLocale, GuideSection, GuideText, GuideWords } from './guides/types.ts';
export { groupName } from './home/group-name.ts';
export { homeWords } from './home/index.ts';
export type { HomeWords, OpenWords } from './home/types.ts';
export { measuredFigures, photoShows } from './content/measured/index.ts';
export { capitalised, languageList, languagesOrCount } from './languages.ts';
export { bodyText, LINK, sharedShare } from './similarity.ts';
export type {
  Details,
  LocalContent,
  OptionLabels,
  PageContent,
  Question,
  ToolContent,
  ToolLabels,
} from './content/types.ts';
export { splitLegal } from './legal/check.ts';
export { legalContent, legalContentWithAds, legalProblems, type LegalId } from './legal/index.ts';
export { statedPrivacyFacts } from './legal/privacy.ts';
export { statedPrivacyFactsWithAds } from './legal/privacy-with-ads.ts';
export type { LegalBlock, LegalText, LegalValue } from './legal/types.ts';
export {
  hasLegalPages,
  isLocale,
  legalLocales,
  locales,
  type LegalLocale,
  type Locale,
  type LocaleInfo,
} from './locales.ts';
export type { MessagePart } from './format.ts';
export { headingPieces } from './unbroken.ts';
export {
  createPartsTranslator,
  createSays,
  createTranslator,
  type MessageKey,
  type Translate,
} from './translate.ts';
