import { describe, expect, test } from 'vitest';
import type { Locale } from '../locales.ts';
import { toolContent } from './index.ts';

const TOOL = 'pdf-to-word';

/** A Word file is text to edit. No text of the tool says that it is more (docs/tools/pdf-to-word.md). */
const never: Readonly<Record<Locale, RegExp>> = {
  en: /same (look|layout|format)|looks? the same|exact|identical|perfect|(without|no|zero) (errors|mistakes)|error-free|flawless|100 ?%/i,
  ar: /نفس (الشكل|التنسيق|المظهر)|بالشكل نفسه|مطابق|طبق الأصل|(بدون|بلا|دون|من غير) أ?خطاء|دون أي خطأ|مثالي|100 ?%|١٠٠|٪/,
  es: /mism[oa] (aspecto|diseño|formato|apariencia)|idéntic|exact|perfect|sin errores|100 ?%/i,
  pt: /mesm[oa] (aspecto|visual|layout|formato|aparência)|idêntic|exat|perfeit|sem erros|100 ?%/i,
  fr: /même (aspect|apparence|mise en page|format)|identique|exact|parfait|sans (erreur|faute)|100 ?%/i,
  de: /(gleiche[srn]?|dasselbe|selbe[ns]?) (Aussehen|Layout|Format)|identisch|exakt|perfekt|fehlerfrei|ohne Fehler|100 ?%/i,
  it: /stess[oa] (aspetto|layout|formato|impaginazione)|identic|esatt|perfett|senza errori|100 ?%/i,
};

describe.each(Object.keys(never) as Locale[])('%s', (locale) => {
  const content = toolContent[TOOL];
  const { page, labels, name, summary, keywords, variants } = content ?? {};
  const all = JSON.stringify(
    [page, labels, name, summary, keywords, variants?.['scan']].map((one) => one?.[locale]),
  );

  test('never promises the look of the PDF, or that nothing is wrong', () => {
    expect(all.length).toBeGreaterThan(4000);
    expect(all.match(never[locale])).toBeNull();
  });

  test('claims no connection with the maker of Word', () => {
    expect(all).not.toMatch(/microsoft|office/i);
  });
});
