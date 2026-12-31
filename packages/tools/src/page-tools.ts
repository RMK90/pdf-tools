import { z } from 'zod';
import { slugsOf } from './addresses/index.ts';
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
  slugs: slugsOf('split'),
  group: 'organise',
  related: ['extract-pages', 'delete-pages', 'merge', 'compress', 'unzip'],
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
  slugs: slugsOf('extract-pages'),
  group: 'organise',
  related: ['split', 'delete-pages', 'merge', 'pdf-to-images', 'pdf-to-word'],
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
  slugs: slugsOf('delete-pages'),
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
  slugs: slugsOf('reorder'),
  group: 'organise',
  related: ['delete-pages', 'rotate', 'merge', 'page-numbers', 'edit-pdf'],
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
  slugs: slugsOf('rotate'),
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
