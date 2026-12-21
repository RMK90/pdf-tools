import { z } from 'zod';
import type { ToolDefinition } from './types.ts';

export const merge: ToolDefinition = {
  id: 'merge',
  tier: 1,
  phase: 1,
  slugs: { en: 'merge-pdf', ar: 'دمج-ملفات-pdf' },
  accepts: ['application/pdf'],
  multiFile: true,
  options: z.strictObject({ outline: z.enum(['keep', 'nest', 'none']).default('keep') }),
  limits: { maxBytes: 500_000_000 },
  run: { kind: 'browser', operation: 'merge', minFiles: 2, outputName: 'merged.pdf' },
};
