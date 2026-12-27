import { countChoices, locales } from '@pdf-tools/i18n';
import { z } from 'zod';
import { slugsOf } from './addresses/index.ts';
import { colour } from './fields.ts';
import type { ToolDefinition } from './types.ts';

/** Tools that write on pages, see docs/tools/stamps.md. */
const onePdf = {
  tier: 1,
  phase: 1,
  accepts: ['application/pdf'],
  multiFile: false,
  limits: { maxBytes: 500_000_000 },
} as const satisfies Partial<ToolDefinition>;

const digits = z.enum(['western', 'arabic']).default('western');
/** In millimetres. */
const margin = z.int().min(3).max(50).default(10);
const line = z.string().max(120).default('');
/** For everything that the tool writes (D-109). */
const bold = z.boolean().default(false);

export const watermark: ToolDefinition = {
  ...onePdf,
  id: 'watermark',
  slugs: slugsOf('watermark'),
  group: 'edit',
  related: ['page-numbers', 'header-footer', 'protect', 'flatten'],
  next: ['page-numbers', 'flatten', 'protect'],
  options: z.strictObject({
    kind: z.enum(['text', 'picture']).default('text'),
    text: line,
    bold,
    colour: colour.default('#b91c1c'),
    position: z
      .enum([
        'diagonal',
        'top-left',
        'top-center',
        'top-right',
        'middle-left',
        'middle-center',
        'middle-right',
        'bottom-left',
        'bottom-center',
        'bottom-right',
      ])
      .default('diagonal'),
    rotation: z.int().min(-180).max(180).default(0),
    size: z.int().min(5).max(100).default(60),
    opacity: z.int().min(5).max(100).default(30),
    layer: z.enum(['above', 'below']).default('above'),
  }),
  shownWhen: {
    text: { option: 'kind', is: 'text' },
    bold: { option: 'kind', is: 'text' },
    colour: { option: 'kind', is: 'text' },
    rotation: {
      option: 'position',
      is: [
        'top-left',
        'top-center',
        'top-right',
        'middle-left',
        'middle-center',
        'middle-right',
        'bottom-left',
        'bottom-center',
        'bottom-right',
      ],
    },
  },
  moreOptions: ['rotation', 'layer'],
  run: {
    kind: 'browser',
    operation: 'watermark',
    minFiles: 1,
    pages: { choice: 'some', canRotate: false, canMove: false },
    stage: 'preview',
    asksPicture: { option: 'kind', is: 'picture' },
    writesText: true,
    offersBold: true,
  },
};

export const pageNumbers: ToolDefinition = {
  ...onePdf,
  id: 'page-numbers',
  slugs: slugsOf('page-numbers'),
  group: 'edit',
  related: ['header-footer', 'bates', 'watermark', 'merge', 'reorder'],
  next: ['watermark', 'compress', 'protect'],
  options: z.strictObject({
    position: z
      .enum(['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'])
      .default('bottom-center'),
    format: z.enum(['number', 'of', ...Object.keys(countChoices)]).default('number'),
    digits,
    firstPage: z.int().min(1).max(100_000).default(1),
    start: z.int().min(0).max(100_000).default(1),
    margin,
    size: z.int().min(6).max(36).default(11),
    bold,
  }),
  moreOptions: ['margin', 'size', 'bold'],
  run: {
    kind: 'browser',
    operation: 'page-numbers',
    minFiles: 1,
    stage: 'preview',
    writesText: true,
    offersBold: true,
  },
};

/** For all files together, in the order of the list. */
export const bates: ToolDefinition = {
  ...onePdf,
  phase: 2,
  multiFile: true,
  id: 'bates',
  slugs: slugsOf('bates'),
  group: 'edit',
  related: ['page-numbers', 'merge', 'header-footer', 'protect'],
  next: ['merge', 'compress', 'protect'],
  options: z.strictObject({
    prefix: z.string().max(40).default(''),
    start: z.int().min(0).max(999_999_999).default(1),
    length: z.int().min(1).max(12).default(6),
    suffix: z.string().max(40).default(''),
    position: z
      .enum(['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'])
      .default('bottom-right'),
    digits,
    margin,
    size: z.int().min(6).max(36).default(10),
    bold,
  }),
  moreOptions: ['margin', 'size', 'bold'],
  run: {
    kind: 'browser',
    operation: 'bates',
    minFiles: 1,
    stage: 'preview',
    numbersFiles: true,
    writesText: true,
    offersBold: true,
  },
};

export const headerFooter: ToolDefinition = {
  ...onePdf,
  id: 'header-footer',
  slugs: slugsOf('header-footer'),
  group: 'edit',
  related: ['page-numbers', 'watermark', 'metadata', 'merge'],
  next: ['watermark', 'compress', 'protect'],
  options: z.strictObject({
    direction: z.enum(['ltr', 'rtl']).default('ltr'),
    // Of the date and of "Page 1 of 9". It begins with the language of the page.
    language: z.enum(Object.keys(locales)).default('en'),
    headerStart: line,
    headerCenter: line,
    headerEnd: line,
    footerStart: line,
    footerCenter: line,
    footerEnd: line,
    digits,
    margin,
    size: z.int().min(6).max(36).default(10),
    bold,
  }),
  moreOptions: ['direction', 'language', 'digits', 'margin', 'size', 'bold'],
  run: {
    kind: 'browser',
    operation: 'header-footer',
    minFiles: 1,
    stage: 'header',
    writesText: true,
    offersBold: true,
  },
};
