import { z } from 'zod';
import type { ToolDefinition, VariantDefinition } from './types.ts';

/** Tools that take or make pictures, see docs/tools/images.md. */
const inBrowser = { tier: 1, phase: 1, limits: { maxBytes: 500_000_000 } } as const;

export const imagesToPdf: ToolDefinition = {
  ...inBrowser,
  id: 'images-to-pdf',
  slugs: { en: 'images-to-pdf', ar: 'تحويل-الصور-إلى-pdf' },
  group: 'convert',
  related: ['pdf-to-images', 'resize-image', 'compress', 'merge'],
  // The whole group, so that phones offer their photographs. The content decides what is read.
  accepts: ['image/*'],
  multiFile: true,
  options: z.strictObject({
    page: z.enum(['image', 'a4', 'letter']).default('image'),
    orientation: z.enum(['auto', 'portrait', 'landscape']).default('auto'),
    margin: z.enum(['none', 'small', 'large']).default('none'),
  }),
  shownWhen: { orientation: { option: 'page', is: ['a4', 'letter'] } },
  run: { kind: 'browser', operation: 'images-to-pdf', minFiles: 1 },
  variants: (['jpg', 'png', 'webp'] as const).map((format): VariantDefinition => ({
    id: format,
    slugs: { en: `${format}-to-pdf`, ar: `تحويل-${format}-إلى-pdf` },
    options: {},
  })),
};

export const pdfToImages: ToolDefinition = {
  ...inBrowser,
  id: 'pdf-to-images',
  slugs: { en: 'pdf-to-images', ar: 'تحويل-pdf-إلى-صور' },
  group: 'convert',
  related: ['images-to-pdf', 'extract-pages', 'resize-image', 'crop'],
  accepts: ['application/pdf'],
  multiFile: false,
  options: z.strictObject({
    format: z.enum(['jpg', 'png']).default('jpg'),
    dpi: z.enum(['72', '150', '300']).default('150'),
  }),
  run: {
    kind: 'browser',
    operation: 'pdf-to-images',
    minFiles: 1,
    pages: { choice: 'some', canRotate: false, canMove: false },
  },
  variants: (['jpg', 'png'] as const).map((format): VariantDefinition => ({
    id: format,
    slugs: { en: `pdf-to-${format}`, ar: `تحويل-pdf-إلى-${format}` },
    options: { format },
  })),
};

export const resizeImage: ToolDefinition = {
  ...inBrowser,
  id: 'resize-image',
  slugs: { en: 'resize-image', ar: 'تغيير-حجم-الصورة' },
  group: 'optimise',
  related: ['images-to-pdf', 'compress-to-size', 'pdf-to-images'],
  accepts: ['image/*'],
  multiFile: false,
  options: z.strictObject({
    size: z.enum(['keep', 'exact']).default('keep'),
    width: z.int().min(1).max(10_000).default(800),
    height: z.int().min(1).max(10_000).default(800),
    fit: z.enum(['fit', 'crop']).default('fit'),
    limit: z.enum(['none', 'most']).default('none'),
    kilobytes: z.int().min(5).max(50_000).default(200),
    format: z.enum(['jpg', 'png']).default('jpg'),
  }),
  shownWhen: {
    width: { option: 'size', is: 'exact' },
    height: { option: 'size', is: 'exact' },
    fit: { option: 'size', is: 'exact' },
    kilobytes: { option: 'limit', is: 'most' },
  },
  run: { kind: 'browser', operation: 'resize-image', minFiles: 1, withoutEngine: true },
  // Sizes that upload forms often ask for.
  variants: [20, 50, 100, 200].map((kilobytes): VariantDefinition => ({
    id: `${String(kilobytes)}kb`,
    slugs: {
      en: `resize-image-to-${String(kilobytes)}kb`,
      ar: `تصغير-حجم-الصورة-إلى-${String(kilobytes)}-كيلوبايت`,
    },
    options: { limit: 'most', kilobytes },
  })),
};
