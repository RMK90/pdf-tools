import type { Catalogue } from './format.ts';
import type { Locale } from './locales.ts';
import { ar } from './messages/ar.ts';
import { en } from './messages/en.ts';

export const catalogues = { en, ar } as const satisfies Record<Locale, Catalogue>;
