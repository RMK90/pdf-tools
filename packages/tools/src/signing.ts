import { z } from 'zod';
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
  slugs: { en: 'sign-pdf', ar: 'توقيع-pdf' },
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
  slugs: { en: 'add-text-to-pdf', ar: 'الكتابة-على-ملف-pdf' },
  group: 'sign',
  related: ['fill-form', 'sign', 'flatten', 'page-numbers'],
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
  slugs: { en: 'fill-pdf-form', ar: 'تعبئة-نموذج-pdf' },
  group: 'sign',
  related: ['add-text', 'sign', 'flatten', 'protect', 'unlock'],
  next: ['sign', 'flatten', 'protect'],
  options: z.strictObject({ flatten: z.boolean().default(false) }),
  run: { kind: 'browser', operation: 'fill-form', minFiles: 1, stage: 'form', writesText: true },
};

export const flatten: ToolDefinition = {
  ...onePdf,
  id: 'flatten',
  slugs: { en: 'flatten-pdf', ar: 'تسطيح-pdf' },
  group: 'sign',
  related: ['add-text', 'fill-form', 'sign', 'protect', 'compress'],
  next: ['protect', 'compress'],
  options: z.strictObject({ what: z.enum(['both', 'forms', 'comments']).default('both') }),
  run: { kind: 'browser', operation: 'flatten', minFiles: 1, writesText: true },
};
