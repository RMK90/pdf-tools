import { z } from 'zod';
import type { ToolDefinition } from './types.ts';

/** Takes the text out of a PDF, see docs/tools/pdf-to-text.md. */
export const pdfToText: ToolDefinition = {
  id: 'pdf-to-text',
  tier: 1,
  phase: 2,
  slugs: { en: 'pdf-to-text', ar: 'تحويل-pdf-إلى-نص' },
  group: 'convert',
  related: ['pdf-to-images', 'extract-pages', 'add-text', 'compress'],
  accepts: ['application/pdf'],
  multiFile: false,
  options: z.strictObject({}),
  limits: { maxBytes: 500_000_000 },
  run: { kind: 'browser', operation: 'pdf-to-text', minFiles: 1 },
};
