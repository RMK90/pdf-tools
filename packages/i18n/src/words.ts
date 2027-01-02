/**
 * For the tool frame: everything about languages but their words. The frame loads those of the one
 * language it shows, and passes them to "useCatalogue". "index.ts" brings the words of all.
 */
export { isolate } from './bidi.ts';
export { countLine, documentLanguage, longDate } from './drawn.ts';
export type { PhotoToolWords } from './content/id-photo/types.ts';
export type { OptionLabels, ToolLabels } from './content/types.ts';
export type { OpenWords } from './home/types.ts';
export { formatMessage, type Catalogue, type MessagePart } from './format.ts';
export { isLastPage } from './typed.ts';
export { isLocale, locales, type Locale } from './locales.ts';
export { headingPieces } from './unbroken.ts';
export {
  createPartsTranslator,
  createSays,
  createTranslator,
  useCatalogue,
  type MessageKey,
  type PlainKey,
  type Translate,
} from './translate.ts';
