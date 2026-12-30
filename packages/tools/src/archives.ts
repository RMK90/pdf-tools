import { z } from 'zod';
import { slugsOf } from './addresses/index.ts';
import type { ToolDefinition } from './types.ts';

/** Files of any kind into one ZIP. Which password opens where: docs/studies/zip-passwords.md. */
export const zip: ToolDefinition = {
  id: 'zip',
  tier: 1,
  phase: 2,
  slugs: slugsOf('zip'),
  group: 'convert',
  related: ['compress', 'compress-image', 'protect', 'merge', 'unzip'],
  // Nothing takes a ZIP but the tool that opens one.
  next: [],
  accepts: ['*/*'],
  multiFile: true,
  options: z.strictObject({
    password: z.enum(['none', 'strong', 'weak']).default('none'),
    hideNames: z.boolean().default(false),
    email: z.enum(['off', 'mb10', 'mb20', 'mb25', 'other']).default('off'),
    megabytes: z.number().min(1).max(150).default(15),
    thinScans: z.boolean().default(false),
    clean: z.boolean().default(false),
  }),
  shownWhen: {
    hideNames: { option: 'password', is: ['strong', 'weak'] },
    megabytes: { option: 'email', is: 'other' },
    thinScans: { option: 'email', is: ['mb10', 'mb20', 'mb25', 'other'] },
  },
  moreOptions: ['email', 'megabytes', 'thinScans', 'clean'],
  limits: { maxBytes: 500_000_000, maxFiles: 1000 },
  run: { kind: 'browser', operation: 'zip', minFiles: 1, archives: true },
  stagingOnly: true,
};

/** What is in a ZIP, and out of it what is needed. */
export const unzip: ToolDefinition = {
  id: 'unzip',
  tier: 1,
  phase: 2,
  slugs: slugsOf('unzip'),
  group: 'convert',
  related: ['zip', 'merge', 'compress', 'inspect'],
  next: [],
  accepts: ['application/zip', 'application/x-zip-compressed', 'application/x-zip'],
  multiFile: false,
  options: z.strictObject({}),
  limits: { maxBytes: 500_000_000 },
  run: {
    kind: 'browser',
    operation: 'unzip',
    minFiles: 1,
    archives: true,
    withoutEngine: true,
  },
  stagingOnly: true,
};
