import { z } from 'zod';
import type { ToolDefinition, VariantDefinition } from './types.ts';

/** Both tools make one file smaller, see docs/tools/compress.md. */
const onePdf = {
  tier: 1,
  phase: 1,
  accepts: ['application/pdf'],
  multiFile: false,
  limits: { maxBytes: 500_000_000 },
} as const satisfies Partial<ToolDefinition>;

const extras = {
  grayscale: z.boolean().default(false),
  stripMetadata: z.boolean().default(false),
};

export const compress: ToolDefinition = {
  ...onePdf,
  id: 'compress',
  slugs: { en: 'compress-pdf', ar: 'ضغط-ملف-pdf' },
  group: 'optimise',
  related: ['compress-to-size', 'merge', 'split', 'protect'],
  options: z.strictObject({
    preset: z.enum(['light', 'balanced', 'strong']).default('balanced'),
    ...extras,
  }),
  run: { kind: 'browser', operation: 'compress', minFiles: 1 },
};

/** Sizes that upload forms often ask for. */
const targets = [
  { amount: 100, unit: 'kb', ar: '100-كيلوبايت' },
  { amount: 200, unit: 'kb', ar: '200-كيلوبايت' },
  { amount: 300, unit: 'kb', ar: '300-كيلوبايت' },
  { amount: 500, unit: 'kb', ar: '500-كيلوبايت' },
  { amount: 1, unit: 'mb', ar: '1-ميجابايت' },
  { amount: 2, unit: 'mb', ar: '2-ميجابايت' },
] as const;

export const compressToSize: ToolDefinition = {
  ...onePdf,
  id: 'compress-to-size',
  slugs: { en: 'compress-pdf-to-size', ar: 'ضغط-ملف-pdf-إلى-حجم-محدد' },
  group: 'optimise',
  related: ['compress', 'split', 'resize-image', 'delete-pages'],
  options: z.strictObject({
    target: z.int().min(1).max(500_000).default(1),
    unit: z.enum(['kb', 'mb']).default('mb'),
    ...extras,
  }),
  run: { kind: 'browser', operation: 'compress-to-size', minFiles: 1 },
  variants: targets.map(({ amount, unit, ar }): VariantDefinition => ({
    id: `${String(amount)}${unit}`,
    slugs: { en: `compress-pdf-to-${String(amount)}${unit}`, ar: `ضغط-ملف-pdf-إلى-${ar}` },
    options: { target: amount, unit },
  })),
};
