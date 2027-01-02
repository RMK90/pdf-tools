import type { Locale } from '../locales.ts';
import { arabicText as arabicTextAr } from './ar/arabic-text.ts';
import { howWeTest as howWeTestAr } from './ar/how-we-test.ts';
import { pdfMetadata as pdfMetadataAr } from './ar/pdf-metadata.ts';
import { words as wordsAr } from './ar/words.ts';
import { arabicText as arabicTextEn } from './en/arabic-text.ts';
import { howWeTest as howWeTestEn } from './en/how-we-test.ts';
import { pdfMetadata as pdfMetadataEn } from './en/pdf-metadata.ts';
import { words as wordsEn } from './en/words.ts';
import type { GuideLocale, GuideText, GuideWords } from './types.ts';

/** By the id of the guide. */
export const guideContent: Readonly<Record<string, Readonly<Record<GuideLocale, GuideText>>>> = {
  'pdf-metadata': { en: pdfMetadataEn, ar: pdfMetadataAr },
  'arabic-text': { en: arabicTextEn, ar: arabicTextAr },
  'how-we-test': { en: howWeTestEn, ar: howWeTestAr },
};

export const guideWords: Readonly<Record<GuideLocale, GuideWords>> = { en: wordsEn, ar: wordsAr };

export const hasGuides = (locale: Locale): locale is GuideLocale =>
  Object.hasOwn(guideWords, locale);
