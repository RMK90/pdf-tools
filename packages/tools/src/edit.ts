import { z } from 'zod';
import { slugsOf } from './addresses/index.ts';
import { waitsWithNewSite } from './new-site.ts';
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

/** Several kinds of work on one file, with one undo and one save. See docs/tools/edit-pdf.md. */
export const editPdf: ToolDefinition = {
  ...onePdf,
  id: 'edit-pdf',
  slugs: slugsOf('edit-pdf'),
  group: 'edit',
  related: ['add-text', 'reorder', 'sign', 'fill-form', 'redact'],
  next: ['sign', 'compress', 'protect'],
  options: z.strictObject({}),
  ...waitsWithNewSite,
  run: {
    kind: 'browser',
    operation: 'edit-pdf',
    minFiles: 1,
    pages: { choice: 'act', canRotate: true, canMove: true, canDelete: true },
    stage: 'editor',
    writesText: true,
    offersBold: true,
  },
};

export const crop: ToolDefinition = {
  ...onePdf,
  id: 'crop',
  slugs: slugsOf('crop'),
  group: 'edit',
  related: ['extract-pages', 'rotate', 'page-numbers', 'pdf-to-images', 'compress'],
  next: ['page-numbers', 'compress', 'pdf-to-images'],
  options: z.strictObject({
    top: side,
    right: side,
    bottom: side,
    left: side,
    space: z.int().min(0).max(50).default(5),
  }),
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
  slugs: slugsOf('metadata'),
  group: 'protect',
  related: ['inspect', 'redact', 'protect', 'header-footer', 'compress'],
  next: ['protect', 'compress'],
  options: z.strictObject({ what: z.enum(['edit', 'remove']).default('edit') }),
  run: { kind: 'browser', operation: 'metadata', minFiles: 1, editsProperties: true },
};
