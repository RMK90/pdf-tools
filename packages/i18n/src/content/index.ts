import type { Locale } from '../locales.ts';
import { compress } from './compress.ts';
import { compressToSize } from './compress-to-size.ts';
import { deletePages } from './delete-pages.ts';
import { extractPages } from './extract-pages.ts';
import { merge } from './merge.ts';
import { reorder } from './reorder.ts';
import { rotate } from './rotate.ts';
import { split } from './split.ts';
import type { ToolContent } from './types.ts';

/** Page text by tool id. Every tool in the registry needs an entry. */
export const toolContent: Readonly<Record<string, ToolContent<Locale>>> = {
  merge,
  split,
  'extract-pages': extractPages,
  'delete-pages': deletePages,
  reorder,
  rotate,
  compress,
  'compress-to-size': compressToSize,
};
