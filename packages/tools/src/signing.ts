import { z } from 'zod';
import { slugsOf } from './addresses/index.ts';
import type { ToolDefinition } from './types.ts';

/** Tools that put signatures on pages and work with forms, see docs/tools/signing.md. */
const onePdf = {
  tier: 1,
  phase: 1,
  accepts: ['application/pdf'],
  multiFile: false,
  limits: { maxBytes: 500_000_000 },
} as const satisfies Partial<ToolDefinition>;

export const sign: ToolDefinition = {
  ...onePdf,
  id: 'sign',
  slugs: slugsOf('sign'),
  group: 'sign',
  related: ['add-text', 'fill-form', 'flatten', 'protect', 'merge'],
  next: ['flatten', 'protect', 'compress'],
  options: z.strictObject({}),
  run: { kind: 'browser', operation: 'sign', minFiles: 1, stage: 'sign', writesText: true },
};

/** See docs/tools/add-text.md. */
export const addText: ToolDefinition = {
  ...onePdf,
  id: 'add-text',
  slugs: slugsOf('add-text'),
  group: 'sign',
  related: ['fill-form', 'sign', 'flatten', 'page-numbers', 'edit-pdf'],
  next: ['sign', 'flatten', 'protect'],
  options: z.strictObject({}),
  run: {
    kind: 'browser',
    operation: 'add-text',
    minFiles: 1,
    stage: 'text',
    writesText: true,
    offersBold: true,
  },
};

export const fillForm: ToolDefinition = {
  ...onePdf,
  id: 'fill-form',
  slugs: slugsOf('fill-form'),
  group: 'sign',
  related: ['add-text', 'sign', 'flatten', 'protect', 'unlock'],
  next: ['sign', 'flatten', 'protect'],
  options: z.strictObject({ flatten: z.boolean().default(false) }),
  run: { kind: 'browser', operation: 'fill-form', minFiles: 1, stage: 'form', writesText: true },
};

export const flatten: ToolDefinition = {
  ...onePdf,
  id: 'flatten',
  slugs: slugsOf('flatten'),
  group: 'sign',
  related: ['add-text', 'fill-form', 'sign', 'protect', 'compress'],
  next: ['protect', 'compress', 'pdf-to-word'],
  options: z.strictObject({ what: z.enum(['both', 'forms', 'comments']).default('both') }),
  run: { kind: 'browser', operation: 'flatten', minFiles: 1, writesText: true },
};
