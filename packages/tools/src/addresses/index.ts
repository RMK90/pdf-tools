import type { Locale } from '@pdf-tools/i18n';
import type { Slugs } from '../types.ts';
import { ar } from './ar.ts';
import { en } from './en.ts';
import { es } from './es.ts';
import { de } from './de.ts';
import { it } from './it.ts';
import { fr } from './fr.ts';
import { pt } from './pt.ts';

/** By the id of a page: a tool, "tool/variant", or a page about the site. */
export type Addresses = Readonly<Record<string, string>>;

const addresses: Readonly<Record<Locale, Addresses>> = { en, ar, es, de, it, fr, pt };

/**
 * The address of a page in every language. After a language is public, changing one needs a redirect
 * (docs/KEYWORDS.md). A language without its own legal pages has no address for them.
 */
export function slugsOf(id: string): Slugs {
  return Object.fromEntries(
    Object.entries(addresses).flatMap(([locale, known]) =>
      known[id] === undefined ? [] : [[locale, known[id]]],
    ),
  );
}
