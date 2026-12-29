import { z } from 'zod';
import { slugsOf } from './addresses/index.ts';
import type { ToolDefinition } from './types.ts';

/** Names the letters of Arabic text anew where its fonts say what they are, see docs/tools/repair-arabic.md. */
export const repairArabic: ToolDefinition = {
  id: 'repair-arabic',
  tier: 1,
  phase: 2,
  slugs: slugsOf('repair-arabic'),
  // Beside "pdf-to-text", which people with this trouble also look for.
  group: 'convert',
  related: ['pdf-to-text', 'pdf-to-word', 'repair', 'inspect', 'compress'],
  next: ['pdf-to-word', 'pdf-to-text', 'compress'],
  accepts: ['application/pdf'],
  multiFile: false,
  options: z.strictObject({}),
  limits: { maxBytes: 500_000_000 },
  run: {
    kind: 'browser',
    operation: 'repair-arabic',
    minFiles: 1,
    stage: 'letters',
    needsMoreEngine: true,
  },
};

/** Brings back damaged files, see docs/tools/repair.md. */
export const repair: ToolDefinition = {
  id: 'repair',
  tier: 1,
  phase: 2,
  slugs: slugsOf('repair'),
  group: 'edit',
  related: ['merge', 'compress', 'unlock', 'pdf-to-images', 'repair-arabic'],
  next: ['compress', 'merge'],
  accepts: ['application/pdf'],
  multiFile: false,
  options: z.strictObject({}),
  limits: { maxBytes: 500_000_000 },
  run: { kind: 'browser', operation: 'repair', minFiles: 1, takesDamaged: true },
};
