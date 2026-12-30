import type { Locale } from '../locales.ts';
import { ar } from './ar/index.ts';
import { en } from './en/index.ts';
import { es } from './es/index.ts';
import { de } from './de/index.ts';
import { it } from './it/index.ts';
import { fr } from './fr/index.ts';
import { pt } from './pt/index.ts';
import type { LocalContent, ToolContent } from './types.ts';

/** One folder for each language, all built alike. "checkContent" compares them with the first. */
const byLocale: Readonly<Record<Locale, Readonly<Record<string, LocalContent>>>> = {
  en,
  ar,
  es,
  de,
  it,
  fr,
  pt,
};

/**
 * Tools that are written in some languages alone, while the owner tries them on staging. Every other one
 * needs its text in every language.
 */
const inSomeLanguages: Readonly<Record<string, readonly Locale[]>> = {
  'edit-pdf': ['en', 'ar'],
  'repair-arabic': ['en', 'ar'],
  unzip: ['en', 'ar'],
};

/** In place of a text that is not written. Never that of another language, which nobody would notice. */
const unwritten: LocalContent = {
  page: { title: '', description: '', h1: '', intro: '', howTo: [], faq: [], goodToKnow: [] },
  labels: { start: '', working: '', done: '', options: {} },
  name: '',
  summary: '',
  keywords: [],
  variants: {},
};

/** Page text by tool id, and then by language. */
export const toolContent: Readonly<Record<string, ToolContent<Locale>>> = Object.fromEntries(
  Object.keys(en).map((id) => [id, inEveryLocale(id)]),
);

function inEveryLocale(id: string): ToolContent<Locale> {
  const only = inSomeLanguages[id];
  const all = Object.entries(byLocale).map(([locale, content]) => {
    const isMeant = only === undefined || only.some((one) => one === locale);
    const text = isMeant ? content[id] : unwritten;
    if (text === undefined) throw new Error(`${id} (${locale}): content is missing`);
    return [locale, text] as const;
  });
  const each = <Part>(part: (text: LocalContent) => Part) =>
    Object.fromEntries(all.map(([locale, text]) => [locale, part(text)])) as Record<Locale, Part>;
  const variants = new Set(all.flatMap(([, text]) => Object.keys(text.variants)));
  return {
    ...(only === undefined ? {} : { only }),
    page: each(({ page }) => page),
    labels: each(({ labels }) => labels),
    name: each(({ name }) => name),
    summary: each(({ summary }) => summary),
    keywords: each(({ keywords }) => keywords),
    variants: Object.fromEntries(
      [...variants].map((variant) => [
        variant,
        // The registry check says when one is missing that should be there.
        Object.fromEntries(
          all.flatMap(([locale, text]) => {
            const page = text.variants[variant];
            return page === undefined ? [] : [[locale, page]];
          }),
        ),
      ]),
    ),
  };
}
