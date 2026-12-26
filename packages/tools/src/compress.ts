import { z } from 'zod';
import { sizeSlug } from './sizes.ts';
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
  next: ['protect', 'merge'],
  options: z.strictObject({
    preset: z.enum(['light', 'balanced', 'strong']).default('balanced'),
    ...extras,
  }),
  run: { kind: 'browser', operation: 'compress', minFiles: 1 },
};

/** Sizes that upload forms often ask for. */
const targets = [
  [100, 'kb'],
  [200, 'kb'],
  [300, 'kb'],
  [500, 'kb'],
  [1, 'mb'],
  [2, 'mb'],
  [3, 'mb'],
  [5, 'mb'],
  [10, 'mb'],
] as const;

export const compressToSize: ToolDefinition = {
  ...onePdf,
  id: 'compress-to-size',
  slugs: { en: 'compress-pdf-to-specific-size', ar: 'ضغط-ملف-pdf-إلى-حجم-محدد' },
  group: 'optimise',
  related: ['compress', 'split', 'resize-image', 'delete-pages'],
  next: ['protect', 'merge'],
  options: z.strictObject({
    target: z.int().min(1).max(500_000).default(1),
    unit: z.enum(['kb', 'mb']).default('mb'),
    ...extras,
  }),
  run: { kind: 'browser', operation: 'compress-to-size', minFiles: 1 },
  variantsAre: 'sizes',
  variants: targets.map(([amount, unit]): VariantDefinition => ({
    id: `${String(amount)}${unit}`,
    slugs: {
      en: `compress-pdf-to-${String(amount)}${unit}`,
      ar: `ضغط-pdf-إلى-${sizeSlug(amount, unit)}`,
    },
    options: { target: amount, unit },
  })),
};
