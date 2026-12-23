import type { Locale } from '../locales.ts';
import { privacy } from './privacy.ts';
import { terms } from './terms.ts';
import type { LegalContent } from './types.ts';

export type LegalId = 'privacy' | 'terms';
export const legalContent: Readonly<Record<LegalId, LegalContent<Locale>>> = { privacy, terms };
