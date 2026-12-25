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
  related: ['unlock', 'metadata', 'watermark', 'sign'],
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
  options: z.strictObject({}),
  run: { kind: 'browser', operation: 'unlock', minFiles: 1 },
};
