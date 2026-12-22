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
  options: z.strictObject({
    mode: z.enum(['ranges', 'every', 'bookmarks', 'pages']).default('ranges'),
    every: z.int().min(1).max(1000).default(2),
  }),
  shownWhen: { every: { option: 'mode', is: 'every' } },
  run: {
    kind: 'browser',
    operation: 'split',
    minFiles: 1,
    pages: { choice: 'keep', canRotate: false, canMove: false },
  },
};

export const extractPages: ToolDefinition = {
  ...onePdf,
  id: 'extract-pages',
  slugs: { en: 'extract-pdf-pages', ar: 'استخراج-صفحات-من-pdf' },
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
  slugs: { en: 'delete-pdf-pages', ar: 'حذف-صفحات-من-pdf' },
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
  options: none,
  run: {
    kind: 'browser',
    operation: 'reorder',
    minFiles: 1,
    pages: { choice: 'act', canRotate: false, canMove: true },
  },
};

export const rotate: ToolDefinition = {
  ...onePdf,
  id: 'rotate',
  slugs: { en: 'rotate-pdf', ar: 'تدوير-صفحات-pdf' },
  options: none,
  run: {
    kind: 'browser',
    operation: 'rotate',
    minFiles: 1,
    pages: { choice: 'act', canRotate: true, canMove: false },
  },
};
