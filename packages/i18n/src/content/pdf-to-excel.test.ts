import { describe, expect, test } from 'vitest';
import type { Locale } from '../locales.ts';
import { toolContent } from './index.ts';

const TOOL = 'pdf-to-excel';

/**
 * Tables without lines are missed, and a chart can be taken for one. No text of the tool says that it
 * finds all of them, or that nothing is wrong (docs/tools/pdf-to-excel.md).
 */
const never: Readonly<Record<Locale, RegExp>> = {
  en: /(every|all|any)( (the|of the|your))? tables?\b|exact|accura|identical|perfect|(without|no|zero) (errors|mistakes)|error-free|flawless|100 ?%/i,
  ar: /(كل|جميع|كافة|أي) (ال)?جد(ا)?ول (في|من)|كل الجداول|جميع الجداول|كافة الجداول|كل جدول في الملف|مطابق|طبق الأصل|بدقة|دقيق|(بدون|بلا|دون|من غير) أ?خطاء|دون أي خطأ|مثالي|100 ?%|١٠٠|٪/,
  es: /todas (las|tus|sus) tablas|cualquier tabla|exact|precis|idéntic|perfect|sin errores|100 ?%/i,
  pt: /todas as (suas )?tabelas|qualquer tabela|exat|precis[aã]o|precisa?mente|idêntic|perfeit|sem erros|100 ?%/i,
  fr: /tous (les|vos|ses) tableaux|n'importe quel tableau|exact|précis|identique|parfait|sans (erreur|faute)|100 ?%/i,
  de: /(alle|sämtliche)n? (Ihre |Ihrer )?Tabellen|jede beliebige Tabelle|exakt|genau|präzise|identisch|perfekt|fehlerfrei|ohne Fehler|100 ?%/i,
  it: /tutte le (tue |sue )?tabelle|qualsiasi tabella|esatt|precis|identic|perfett|senza errori|100 ?%/i,
};

/** The first answer says what the tool cannot do: a table without lines (D-176). */
const cannot: Readonly<Record<Locale, RegExp>> = {
  en: /without lines .* often not/,
  ar: /بلا خطوط .* لا تتعرف/,
  es: /sin líneas .* no se reconoce/,
  pt: /sem linhas .* não é reconhecida/,
  fr: /sans lignes .* pas reconnu/,
  de: /ohne Linien .* nicht erkannt/,
  it: /senza linee .* non viene riconosciuta/,
};

describe.each(Object.keys(never) as Locale[])('%s', (locale) => {
  const content = toolContent[TOOL];
  const { page, labels, name, summary, keywords } = content ?? {};
  const all = JSON.stringify([page, labels, name, summary, keywords].map((one) => one?.[locale]));

  test('never promises all tables, or that nothing is wrong', () => {
    expect(all.length).toBeGreaterThan(1500);
    expect(all.match(never[locale])).toBeNull();
  });

  test('the first answer says what the tool cannot do', () => {
    expect(page?.[locale].faq[0]?.answer).toMatch(cannot[locale]);
  });

  test('claims no connection with the maker of Excel', () => {
    expect(all).not.toMatch(/microsoft|office/i);
  });

  test('a sheet is named by its page', () => {
    expect(labels?.[locale].says?.['sheet']).toMatch(/^\p{L}+ \{page\}$/u);
  });
});
