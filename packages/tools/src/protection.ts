import { z } from 'zod';
import type { ToolDefinition } from './types.ts';

/** Tools that lock and unlock one file, see docs/tools/protection.md. */
const onePdf = {
  tier: 1,
  phase: 1,
  accepts: ['application/pdf'],
  multiFile: false,
  limits: { maxBytes: 500_000_000 },
} as const satisfies Partial<ToolDefinition>;

export const protect: ToolDefinition = {
  ...onePdf,
  id: 'protect',
  slugs: { en: 'protect-pdf', ar: 'حماية-ملف-pdf-بكلمة-سر' },
  group: 'protect',
  related: ['unlock', 'redact', 'metadata', 'watermark', 'sign'],
  next: [],
  options: z.strictObject({
    noPrinting: z.boolean().default(false),
    noCopying: z.boolean().default(false),
    noEditing: z.boolean().default(false),
  }),
  run: { kind: 'browser', operation: 'protect', minFiles: 1, asksNewPassword: true },
};

export const unlock: ToolDefinition = {
  ...onePdf,
  id: 'unlock',
  slugs: { en: 'unlock-pdf', ar: 'إزالة-كلمة-السر-من-ملف-pdf' },
  group: 'protect',
  related: ['protect', 'merge', 'compress', 'fill-form', 'repair'],
  next: ['merge', 'compress', 'fill-form'],
  options: z.strictObject({}),
  run: { kind: 'browser', operation: 'unlock', minFiles: 1 },
};

/** Takes out what is under a box, for good, see docs/tools/redact.md. */
export const redact: ToolDefinition = {
  ...onePdf,
  id: 'redact',
  phase: 2,
  slugs: { en: 'redact-pdf', ar: 'حذف-نص-من-pdf' },
  group: 'protect',
  related: ['metadata', 'protect', 'pdf-to-images', 'compare', 'flatten'],
  next: ['metadata', 'protect', 'compress'],
  options: z.strictObject({ colour: z.enum(['black', 'white']).default('black') }),
  run: {
    kind: 'browser',
    operation: 'redact',
    minFiles: 1,
    stage: 'redact',
    needsMoreEngine: true,
  },
};
