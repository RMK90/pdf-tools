import { z } from 'zod';
import { sizeSlug } from './sizes.ts';
import type { ToolDefinition, VariantDefinition } from './types.ts';

/** Tools that take or make pictures, see docs/tools/images.md. */
const inBrowser = { tier: 1, phase: 1, limits: { maxBytes: 500_000_000 } } as const;

export const imagesToPdf: ToolDefinition = {
  ...inBrowser,
  id: 'images-to-pdf',
  slugs: { en: 'images-to-pdf', ar: 'تحويل-الصور-إلى-pdf' },
  group: 'convert',
  related: ['pdf-to-images', 'convert-image', 'resize-image', 'compress', 'merge'],
  next: ['compress', 'page-numbers', 'merge'],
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
  variantsAre: 'formats',
  variants: (['jpg', 'png', 'webp'] as const).map((format): VariantDefinition => ({
    id: format,
    slugs: { en: `${format}-to-pdf`, ar: `تحويل-${format}-إلى-pdf` },
    options: {},
  })),
};

export const pdfToImages: ToolDefinition = {
  ...inBrowser,
  id: 'pdf-to-images',
  slugs: { en: 'pdf-to-images', ar: 'تحويل-pdf-إلى-صورة' },
  group: 'convert',
  related: ['images-to-pdf', 'pdf-to-text', 'extract-pages', 'resize-image', 'crop'],
  next: ['convert-image', 'compress-image', 'resize-image'],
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
  variantsAre: 'formats',
  variants: (['jpg', 'png'] as const).map((format): VariantDefinition => ({
    id: format,
    slugs: { en: `pdf-to-${format}`, ar: `تحويل-pdf-إلى-${format}` },
    options: { format },
  })),
};

export const convertImage: ToolDefinition = {
  ...inBrowser,
  id: 'convert-image',
  phase: 2,
  slugs: { en: 'image-converter', ar: 'تحويل-صيغة-الصورة' },
  group: 'convert',
  related: ['compress-image', 'resize-image', 'images-to-pdf', 'pdf-to-images'],
  next: ['images-to-pdf', 'compress-image', 'resize-image'],
  accepts: ['image/*'],
  multiFile: true,
  options: z.strictObject({ format: z.enum(['jpg', 'png', 'webp']).default('jpg') }),
  run: { kind: 'browser', operation: 'convert-image', minFiles: 1, withoutEngine: true },
  variantsAre: 'formats',
  // Only pairs that every tested browser can read. None of them can read AVIF everywhere.
  variants: (
    [
      ['png', 'jpg'],
      ['jpg', 'png'],
      ['webp', 'jpg'],
      ['webp', 'png'],
      ['jfif', 'jpg'],
    ] as const
  ).map(([from, to]): VariantDefinition => ({
    id: `${from}-to-${to}`,
    slugs: { en: `${from}-to-${to}`, ar: `تحويل-${from}-إلى-${to}` },
    options: { format: to },
  })),
};

export const compressImage: ToolDefinition = {
  ...inBrowser,
  id: 'compress-image',
  phase: 2,
  slugs: { en: 'compress-image', ar: 'ضغط-الصور' },
  group: 'optimise',
  related: ['resize-image', 'convert-image', 'compress', 'images-to-pdf'],
  next: ['images-to-pdf', 'convert-image'],
  accepts: ['image/*'],
  multiFile: true,
  options: z.strictObject({ quality: z.enum(['high', 'medium', 'low']).default('medium') }),
  run: { kind: 'browser', operation: 'compress-image', minFiles: 1, withoutEngine: true },
};

/** Shapes that are one choice. The others take two numbers. */
const cropShapes = [
  'free',
  '1x1',
  '4x5',
  '3x2',
  '16x9',
  '9x16',
  'round',
  '4x6cm',
  'cm',
  'pixels',
] as const;

export const cropImage: ToolDefinition = {
  ...inBrowser,
  id: 'crop-image',
  phase: 2,
  slugs: { en: 'crop-image', ar: 'قص-الصور' },
  group: 'edit',
  related: ['resize-image', 'compress-image', 'convert-image', 'images-to-pdf'],
  next: ['resize-image', 'compress-image', 'images-to-pdf'],
  accepts: ['image/*'],
  multiFile: false,
  options: z.strictObject({
    shape: z.enum(cropShapes).default('free'),
    widthCm: z.number().min(0.5).max(50).default(5),
    heightCm: z.number().min(0.5).max(50).default(5),
    width: z.int().min(1).max(10_000).default(800),
    height: z.int().min(1).max(10_000).default(800),
    format: z.enum(['same', 'jpg', 'png']).default('same'),
  }),
  shownWhen: {
    widthCm: { option: 'shape', is: 'cm' },
    heightCm: { option: 'shape', is: 'cm' },
    width: { option: 'shape', is: 'pixels' },
    height: { option: 'shape', is: 'pixels' },
    // A round picture needs the see-through corners of a PNG.
    format: { option: 'shape', is: cropShapes.filter((shape) => shape !== 'round') },
  },
  run: {
    kind: 'browser',
    operation: 'crop-image',
    minFiles: 1,
    withoutEngine: true,
    cropsPicture: true,
  },
};

const pictureSizes = [
  [20, 'kb'],
  [50, 'kb'],
  [100, 'kb'],
  [200, 'kb'],
  [500, 'kb'],
  [1, 'mb'],
  [2, 'mb'],
] as const;

export const resizeImage: ToolDefinition = {
  ...inBrowser,
  id: 'resize-image',
  slugs: { en: 'resize-image', ar: 'تغيير-حجم-الصورة' },
  group: 'optimise',
  related: ['compress-image', 'crop-image', 'convert-image', 'images-to-pdf', 'compress-to-size'],
  next: ['convert-image', 'crop-image', 'images-to-pdf'],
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
  variantsAre: 'sizes',
  variants: [
    // Sizes that upload forms often ask for.
    ...pictureSizes.map(([amount, unit]): VariantDefinition => ({
      id: `${String(amount)}${unit}`,
      slugs: {
        en: `resize-image-to-${String(amount)}${unit}`,
        ar: `تصغير-حجم-الصورة-إلى-${sizeSlug(amount, unit)}`,
      },
      options: { limit: 'most', kilobytes: unit === 'kb' ? amount : amount * 1000 },
    })),
    {
      id: '480x640',
      slugs: { en: 'resize-image-to-480x640', ar: 'تغيير-حجم-الصورة-إلى-480-640' },
      options: { size: 'exact', width: 480, height: 640 },
    },
  ],
};
