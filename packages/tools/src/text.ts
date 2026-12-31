import { z } from 'zod';
import { slugsOf } from './addresses/index.ts';
import type { ToolDefinition } from './types.ts';

/** Takes the text out of a PDF, see docs/tools/pdf-to-text.md. */
export const pdfToText: ToolDefinition = {
  id: 'pdf-to-text',
  tier: 1,
  phase: 2,
  slugs: slugsOf('pdf-to-text'),
  group: 'convert',
  related: ['pdf-to-word', 'pdf-to-excel', 'ocr', 'pdf-to-images', 'compare'],
  next: [],
  accepts: ['application/pdf'],
  multiFile: false,
  options: z.strictObject({}),
  limits: { maxBytes: 500_000_000 },
  run: { kind: 'browser', operation: 'pdf-to-text', minFiles: 1 },
};

/** Text, tables and pictures of a PDF as a Word file, see docs/tools/pdf-to-word.md. */
export const pdfToWord: ToolDefinition = {
  id: 'pdf-to-word',
  tier: 1,
  phase: 2,
  slugs: slugsOf('pdf-to-word'),
  group: 'convert',
  related: ['pdf-to-text', 'pdf-to-excel', 'ocr', 'pdf-to-images', 'flatten'],
  // No tool takes a Word file.
  next: [],
  // Makes the answers of a form part of its pages, which is where a Word file gets its text from.
  before: ['flatten'],
  accepts: ['application/pdf'],
  multiFile: false,
  options: z.strictObject({ result: z.enum(['layout', 'text']).default('layout') }),
  limits: { maxBytes: 500_000_000 },
  run: {
    kind: 'browser',
    operation: 'pdf-to-word',
    minFiles: 1,
    stage: 'word',
    needsTextEngine: true,
  },
  variantsAre: 'scans',
  variants: [
    {
      id: 'scan',
      slugs: slugsOf('pdf-to-word/scan'),
      options: {},
      readsScans: true,
    },
  ],
};

/** The tables of a PDF as an Excel file, see docs/tools/pdf-to-excel.md. */
export const pdfToExcel: ToolDefinition = {
  id: 'pdf-to-excel',
  tier: 1,
  phase: 2,
  slugs: slugsOf('pdf-to-excel'),
  group: 'convert',
  related: ['pdf-to-word', 'pdf-to-text', 'ocr', 'extract-pages', 'flatten'],
  // No tool takes an Excel file.
  next: [],
  before: ['flatten', 'ocr'],
  accepts: ['application/pdf'],
  multiFile: false,
  options: z.strictObject({
    what: z.enum(['tables', 'rows']).default('tables'),
    sheets: z.enum(['each', 'one']).default('each'),
  }),
  shownWhen: { sheets: { option: 'what', is: 'tables' } },
  moreOptions: ['sheets'],
  limits: { maxBytes: 500_000_000 },
  run: {
    kind: 'browser',
    operation: 'pdf-to-excel',
    minFiles: 1,
    stage: 'tables',
    needsTextEngine: true,
  },
  variantsAre: 'scans',
  variants: [
    {
      id: 'scan',
      slugs: slugsOf('pdf-to-excel/scan'),
      only: ['en', 'ar'],
      options: {},
      readsScans: 'here',
      // Without it, the tables of scans are found for Word files too (docs/tools/scan-to-excel.md).
      stagingOnly: true,
    },
  ],
};

/** Shows what is different between two versions, see docs/tools/compare.md. */
export const compare: ToolDefinition = {
  id: 'compare',
  tier: 1,
  phase: 2,
  slugs: slugsOf('compare'),
  group: 'organise',
  related: ['pdf-to-text', 'merge', 'metadata', 'bates'],
  next: [],
  accepts: ['application/pdf'],
  multiFile: true,
  options: z.strictObject({}),
  limits: { maxBytes: 500_000_000, maxFiles: 2 },
  run: { kind: 'browser', operation: 'compare', needsMoreEngine: true, minFiles: 2 },
};

/** Reads the text of scans and puts it over their pages, see docs/tools/ocr.md. */
export const ocr: ToolDefinition = {
  id: 'ocr',
  tier: 1,
  phase: 3,
  slugs: slugsOf('ocr'),
  group: 'convert',
  related: ['pdf-to-text', 'images-to-pdf', 'rotate', 'compress', 'repair'],
  next: ['pdf-to-word', 'compress', 'pdf-to-text'],
  accepts: ['application/pdf', 'image/*'],
  multiFile: false,
  options: z.strictObject({}),
  limits: { maxBytes: 500_000_000 },
  run: {
    kind: 'browser',
    operation: 'ocr',
    needsTextEngine: true,
    recognises: true,
    minFiles: 1,
  },
};
