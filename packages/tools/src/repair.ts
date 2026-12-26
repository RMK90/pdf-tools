import { z } from 'zod';
import type { ToolDefinition } from './types.ts';

/** Brings back damaged files, see docs/tools/repair.md. */
export const repair: ToolDefinition = {
  id: 'repair',
  tier: 1,
  phase: 2,
  slugs: { en: 'repair-pdf', ar: 'إصلاح-ملف-pdf' },
  group: 'edit',
  related: ['merge', 'compress', 'unlock', 'pdf-to-images'],
  next: ['compress', 'merge'],
  accepts: ['application/pdf'],
  multiFile: false,
  options: z.strictObject({}),
  limits: { maxBytes: 500_000_000 },
  run: { kind: 'browser', operation: 'repair', minFiles: 1, takesDamaged: true },
};
