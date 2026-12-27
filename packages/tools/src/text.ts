import { z } from 'zod';
import { slugsOf } from './addresses/index.ts';
import type { ToolDefinition } from './types.ts';

/** Takes the text out of a PDF, see docs/tools/pdf-to-text.md. */
export const pdfToText: ToolDefinition = {
  id: 'pdf-to-text',
  tier: 1,
  phase: 2,
  slugs: slugsOf('pdf-to-text'),
  group: 'convert',
  related: ['pdf-to-images', 'compare', 'extract-pages', 'add-text', 'compress'],
  next: [],
  accepts: ['application/pdf'],
  multiFile: false,
  options: z.strictObject({}),
  limits: { maxBytes: 500_000_000 },
  run: { kind: 'browser', operation: 'pdf-to-text', minFiles: 1 },
};

/** Shows what is different between two versions, see docs/tools/compare.md. */
export const compare: ToolDefinition = {
  id: 'compare',
  tier: 1,
  phase: 2,
  slugs: slugsOf('compare'),
  group: 'organise',
  related: ['pdf-to-text', 'merge', 'metadata', 'bates'],
  next: [],
  accepts: ['application/pdf'],
  multiFile: true,
  options: z.strictObject({}),
  limits: { maxBytes: 500_000_000, maxFiles: 2 },
  run: { kind: 'browser', operation: 'compare', needsMoreEngine: true, minFiles: 2 },
};
