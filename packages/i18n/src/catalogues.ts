import type { Catalogue } from './format.ts';
import type { Locale } from './locales.ts';
import { ar } from './messages/ar.ts';
import { en } from './messages/en.ts';
import { es } from './messages/es.ts';
import { pt } from './messages/pt.ts';

export const catalogues = { en, ar, es, pt } as const satisfies Record<Locale, Catalogue>;
