import type { Locale } from '../locales.ts';
import { merge } from './merge.ts';
import type { ToolContent } from './types.ts';

/** Page text by tool id. Every tool in the registry needs an entry. */
export const toolContent: Readonly<Record<string, ToolContent<Locale>>> = { merge };
