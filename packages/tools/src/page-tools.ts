import { z } from 'zod';
import type { ToolDefinition } from './types.ts';

/** Tools that change the pages of one file, see docs/tools/pages.md. */
const onePdf = {
  tier: 1,
  phase: 1,
  accepts: ['application/pdf'],
  multiFile: false,
  limits: { maxBytes: 500_000_000 },
} as const satisfies Partial<ToolDefinition>;

const none = z.strictObject({});

export const split: ToolDefinition = {
  ...onePdf,
  id: 'split',
  slugs: { en: 'split-pdf', ar: 'تقسيم-ملف-pdf' },
  group: 'organise',
  related: ['extract-pages', 'delete-pages', 'merge', 'compress'],
  next: ['compress', 'protect', 'merge'],
  options: none,
  run: {
    kind: 'browser',
    operation: 'split',
    minFiles: 1,
    pages: { choice: 'parts', canRotate: false, canMove: false },
  },
};

export const extractPages: ToolDefinition = {
  ...onePdf,
  id: 'extract-pages',
  slugs: { en: 'extract-pages-from-pdf', ar: 'استخراج-صفحات-من-pdf' },
  group: 'organise',
  related: ['split', 'delete-pages', 'merge', 'pdf-to-images'],
  next: ['compress', 'merge', 'protect'],
  options: z.strictObject({ separate: z.boolean().default(false) }),
  run: {
    kind: 'browser',
    operation: 'extract-pages',
    minFiles: 1,
    pages: { choice: 'keep', canRotate: false, canMove: false },
  },
};

export const deletePages: ToolDefinition = {
  ...onePdf,
  id: 'delete-pages',
  slugs: { en: 'delete-pages-from-pdf', ar: 'حذف-صفحات-من-pdf' },
  group: 'organise',
  related: ['extract-pages', 'reorder', 'split', 'rotate'],
  next: ['compress', 'page-numbers', 'reorder'],
  options: none,
  run: {
    kind: 'browser',
    operation: 'delete-pages',
    minFiles: 1,
    pages: { choice: 'remove', canRotate: false, canMove: false },
  },
};

export const reorder: ToolDefinition = {
  ...onePdf,
  id: 'reorder',
  slugs: { en: 'reorder-pdf-pages', ar: 'ترتيب-صفحات-pdf' },
  group: 'organise',
  related: ['delete-pages', 'rotate', 'merge', 'page-numbers'],
  next: ['page-numbers', 'compress', 'protect'],
  options: none,
  run: {
    kind: 'browser',
    operation: 'reorder',
    minFiles: 1,
    // Reorder also turns and deletes, so that one tool does the whole tidying up.
    pages: { choice: 'act', canRotate: true, canMove: true, canDelete: true },
  },
};

export const rotate: ToolDefinition = {
  ...onePdf,
  id: 'rotate',
  slugs: { en: 'rotate-pdf', ar: 'تدوير-صفحات-pdf' },
  group: 'organise',
  related: ['reorder', 'crop', 'delete-pages', 'images-to-pdf'],
  next: ['crop', 'reorder', 'compress'],
  options: none,
  run: {
    kind: 'browser',
    operation: 'rotate',
    minFiles: 1,
    pages: { choice: 'act', canRotate: true, canMove: false },
  },
};
