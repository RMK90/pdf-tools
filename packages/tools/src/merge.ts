import { z } from 'zod';
import { slugsOf } from './addresses/index.ts';
import type { ToolDefinition } from './types.ts';

export const merge: ToolDefinition = {
  id: 'merge',
  tier: 1,
  phase: 1,
  slugs: slugsOf('merge'),
  group: 'organise',
  related: ['split', 'reorder', 'compress', 'page-numbers', 'repair'],
  next: ['compress', 'page-numbers', 'protect'],
  accepts: ['application/pdf'],
  multiFile: true,
  // Bookmarks are always kept (D-040). The engine's other outline modes are not offered.
  options: z.strictObject({}),
  limits: { maxBytes: 500_000_000 },
  run: { kind: 'browser', operation: 'merge', minFiles: 2 },
};
