import type { Catalogue } from './format.ts';
import type { Locale } from './locales.ts';
import { ar } from './messages/ar.ts';
import { en } from './messages/en.ts';
import { es } from './messages/es.ts';
import { it } from './messages/it.ts';
import { fr } from './messages/fr.ts';

export const catalogues = { en, ar, es, it, fr } as const satisfies Record<Locale, Catalogue>;
