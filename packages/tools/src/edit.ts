import { z } from 'zod';
import type { ToolDefinition } from './types.ts';

/** Tools that change what pages show and what a file says about itself, see docs/tools/edit.md. */
const onePdf = {
  tier: 1,
  phase: 1,
  accepts: ['application/pdf'],
  multiFile: false,
  limits: { maxBytes: 500_000_000 },
} as const satisfies Partial<ToolDefinition>;

/** In millimetres. The longest side of a PDF page is 5,080. */
const side = z.number().min(0).max(5000).default(0);

export const crop: ToolDefinition = {
  ...onePdf,
  id: 'crop',
  slugs: { en: 'crop-pdf', ar: 'قص-هوامش-pdf' },
  group: 'edit',
  related: ['extract-pages', 'rotate', 'page-numbers', 'pdf-to-images', 'compress'],
  options: z.strictObject({
    how: z.enum(['margins', 'trim']).default('margins'),
    top: side,
    right: side,
    bottom: side,
    left: side,
    space: z.int().min(0).max(50).default(5),
  }),
  shownWhen: {
    top: { option: 'how', is: 'margins' },
    right: { option: 'how', is: 'margins' },
    bottom: { option: 'how', is: 'margins' },
    left: { option: 'how', is: 'margins' },
    space: { option: 'how', is: 'trim' },
  },
  run: {
    kind: 'browser',
    operation: 'crop',
    minFiles: 1,
    pages: { choice: 'some', canRotate: false, canMove: false },
    stage: 'crop',
  },
};

export const metadata: ToolDefinition = {
  ...onePdf,
  id: 'metadata',
  slugs: { en: 'edit-pdf-metadata', ar: 'تعديل-خصائص-pdf' },
  group: 'protect',
  related: ['protect', 'redact', 'flatten', 'header-footer', 'compress'],
  options: z.strictObject({ what: z.enum(['edit', 'remove']).default('edit') }),
  run: { kind: 'browser', operation: 'metadata', minFiles: 1, editsProperties: true },
};
