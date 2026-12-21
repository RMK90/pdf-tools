import { z } from 'zod';
import type { ToolDefinition } from './types.ts';

/** Exercises the page generator until the first real tool arrives. */
export const placeholder: ToolDefinition = {
  id: 'placeholder',
  tier: 1,
  phase: 0,
  slugs: { en: 'example-tool', ar: 'أداة-تجريبية' },
  accepts: ['application/pdf'],
  multiFile: false,
  options: z.strictObject({ preset: z.boolean().default(false) }),
  limits: { maxBytes: 100 * 1024 * 1024, maxPages: 2000 },
  run: { kind: 'stub' },
  variants: [
    {
      id: 'example',
      slugs: { en: 'with-preset', ar: 'بإعداد-جاهز' },
      options: { preset: true },
    },
  ],
  noindex: true,
};
