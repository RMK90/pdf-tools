import { z } from 'zod';
import { slugsOf } from './addresses/index.ts';
import type { ToolDefinition, VariantDefinition } from './types.ts';

/** Tools that take or make pictures, see docs/tools/images.md. */
const inBrowser = { tier: 1, phase: 1, limits: { maxBytes: 500_000_000 } } as const;

export const imagesToPdf: ToolDefinition = {
  ...inBrowser,
  id: 'images-to-pdf',
  slugs: slugsOf('images-to-pdf'),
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
    slugs: slugsOf(`images-to-pdf/${format}`),
    options: {},
  })),
};

export const pdfToImages: ToolDefinition = {
  ...inBrowser,
  id: 'pdf-to-images',
  slugs: slugsOf('pdf-to-images'),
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
    slugs: slugsOf(`pdf-to-images/${format}`),
    options: { format },
  })),
};

export const convertImage: ToolDefinition = {
  ...inBrowser,
  id: 'convert-image',
  phase: 2,
  slugs: slugsOf('convert-image'),
  group: 'convert',
  related: ['compress-image', 'resize-image', 'images-to-pdf', 'pdf-to-images', 'ocr'],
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
    slugs: slugsOf(`convert-image/${from}-to-${to}`),
    options: { format: to },
  })),
};

export const compressImage: ToolDefinition = {
  ...inBrowser,
  id: 'compress-image',
  phase: 2,
  slugs: slugsOf('compress-image'),
  group: 'optimise',
  related: ['resize-image', 'convert-image', 'compress', 'images-to-pdf', 'zip'],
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

/**
 * Photos for documents and forms (docs/tools/id-photos.md). What they make is small already, so other
 * tools follow than after cropping.
 */
const idPhotoPage = (
  id: string,
  rest: Pick<VariantDefinition, 'idPhoto' | 'only' | 'hasCard' | 'tables'>,
): VariantDefinition => ({
  id,
  slugs: slugsOf(`crop-image/${id}`),
  options: {},
  next: ['resize-image', 'convert-image'],
  ...rest,
});

export const cropImage: ToolDefinition = {
  ...inBrowser,
  id: 'crop-image',
  phase: 2,
  slugs: slugsOf('crop-image'),
  group: 'edit',
  related: ['resize-image', 'compress-image', 'convert-image', 'images-to-pdf'],
  relatedTables: ['crop-image/photo-sizes'],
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
  variantsAre: 'sizes',
  variants: [
    idPhotoPage('id-photo', {
      idPhoto: {},
      hasCard: true,
      tables: { id: 'photo-sizes', slugs: slugsOf('crop-image/photo-sizes') },
    }),
    idPhotoPage('us-visa', { idPhoto: { country: 'us-visa' } }),
    idPhotoPage('dv-lottery', {
      idPhoto: { country: 'US', document: 'dv-lottery' },
      only: ['en', 'ar'],
    }),
    idPhotoPage('photo-signature', { idPhoto: { isForm: true }, only: ['en'] }),
  ],
};

const pictureSizes = [
  [20, 'kb'],
  [50, 'kb'],
  [70, 'kb'],
  [100, 'kb'],
  [200, 'kb'],
  [500, 'kb'],
  [1, 'mb'],
  [2, 'mb'],
] as const;

export const resizeImage: ToolDefinition = {
  ...inBrowser,
  id: 'resize-image',
  slugs: slugsOf('resize-image'),
  group: 'optimise',
  related: ['compress-image', 'crop-image', 'convert-image', 'images-to-pdf', 'compress-to-size'],
  relatedTables: ['crop-image/photo-sizes'],
  next: ['convert-image', 'crop-image', 'images-to-pdf'],
  accepts: ['image/*'],
  multiFile: false,
  options: z.strictObject({
    // 0 is an empty field: the picture's own, what follows from the other side, or no limit.
    width: z.int().min(0).max(10_000).default(0),
    height: z.int().min(0).max(10_000).default(0),
    kilobytes: z.int().min(0).max(50_000).default(0),
    fit: z.enum(['fit', 'crop']).default('fit'),
    format: z.enum(['jpg', 'png']).default('jpg'),
  }),
  run: { kind: 'browser', operation: 'resize-image', minFiles: 1, withoutEngine: true },
  variantsAre: 'sizes',
  variants: [
    // Sizes that upload forms often ask for.
    ...pictureSizes.map(([amount, unit]): VariantDefinition => ({
      id: `${String(amount)}${unit}`,
      slugs: slugsOf(`resize-image/${String(amount)}${unit}`),
      // Asked for in Brazil, and in no other language that was looked at.
      ...(amount === 70 ? { only: ['pt'] as const } : {}),
      options: { kilobytes: unit === 'kb' ? amount : amount * 1000 },
    })),
    {
      id: '480x640',
      slugs: slugsOf('resize-image/480x640'),
      options: { width: 480, height: 640 },
    },
  ],
};
