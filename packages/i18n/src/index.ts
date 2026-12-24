export { isolate } from './bidi.ts';
export { checkCatalogues, checkContent } from './check.ts';
export { toolContent } from './content/index.ts';
export { measuredFigures } from './content/measured/index.ts';
export { bodyText, sharedShare } from './similarity.ts';
export type {
  Details,
  OptionLabels,
  PageContent,
  Question,
  ToolContent,
  ToolLabels,
} from './content/types.ts';
export { checkLegal, splitLegal } from './legal/check.ts';
export { legalContent, legalContentWithAds, type LegalId } from './legal/index.ts';
export { statedPrivacyFacts } from './legal/privacy.ts';
export { statedPrivacyFactsWithAds } from './legal/privacy-with-ads.ts';
export type { LegalBlock, LegalText, LegalValue } from './legal/types.ts';
export { isLocale, locales, type Locale, type LocaleInfo } from './locales.ts';
export type { MessagePart } from './format.ts';
export {
  catalogues,
  createPartsTranslator,
  createTranslator,
  type MessageKey,
  type Translate,
} from './translate.ts';
