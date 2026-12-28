import { z } from 'zod';
import { slugsOf } from './addresses/index.ts';
import type { ToolDefinition } from './types.ts';

/** Tools that lock and unlock one file, see docs/tools/protection.md. */
const onePdf = {
  tier: 1,
  phase: 1,
  accepts: ['application/pdf'],
  multiFile: false,
  limits: { maxBytes: 500_000_000 },
} as const satisfies Partial<ToolDefinition>;

export const protect: ToolDefinition = {
  ...onePdf,
  id: 'protect',
  slugs: slugsOf('protect'),
  group: 'protect',
  related: ['unlock', 'redact', 'metadata', 'watermark', 'sign'],
  next: [],
  options: z.strictObject({
    noPrinting: z.boolean().default(false),
    noCopying: z.boolean().default(false),
    noEditing: z.boolean().default(false),
  }),
  run: { kind: 'browser', operation: 'protect', minFiles: 1, asksNewPassword: true },
};

export const unlock: ToolDefinition = {
  ...onePdf,
  id: 'unlock',
  slugs: slugsOf('unlock'),
  group: 'protect',
  related: ['protect', 'merge', 'compress', 'fill-form', 'repair'],
  next: ['merge', 'compress', 'fill-form'],
  options: z.strictObject({}),
  run: { kind: 'browser', operation: 'unlock', minFiles: 1 },
};

/** Says what the pages do not show, and makes a copy without it, see docs/tools/inspect.md. */
export const inspect: ToolDefinition = {
  ...onePdf,
  id: 'inspect',
  phase: 2,
  slugs: slugsOf('inspect'),
  group: 'protect',
  related: ['metadata', 'redact', 'protect', 'flatten', 'compress'],
  next: ['redact', 'protect', 'compress'],
  // Each is a tick in the report, by the name that the engine has for it.
  options: z.strictObject({
    'covered-text': z.boolean().default(true),
    'hidden-text': z.boolean().default(true),
    'scan-text': z.boolean().default(false),
    'hidden-layers': z.boolean().default(true),
    comments: z.boolean().default(true),
    properties: z.boolean().default(true),
    attachments: z.boolean().default(true),
    scripts: z.boolean().default(true),
    launch: z.boolean().default(true),
    submit: z.boolean().default(true),
    'web-links': z.boolean().default(false),
    thumbnails: z.boolean().default(true),
    'private-notes': z.boolean().default(true),
    answers: z.boolean().default(false),
    'faint-text': z.boolean().default(false),
    'tiny-text': z.boolean().default(false),
  }),
  run: {
    kind: 'browser',
    operation: 'inspect',
    minFiles: 1,
    stage: 'inspect',
    needsMoreEngine: true,
  },
  stagingOnly: true,
};

/** Takes out what is under a box, for good, see docs/tools/redact.md. */
export const redact: ToolDefinition = {
  ...onePdf,
  id: 'redact',
  phase: 2,
  slugs: slugsOf('redact'),
  group: 'protect',
  related: ['metadata', 'inspect', 'protect', 'pdf-to-images', 'compare'],
  next: ['metadata', 'protect', 'compress'],
  options: z.strictObject({ colour: z.enum(['black', 'white']).default('black') }),
  run: {
    kind: 'browser',
    operation: 'redact',
    minFiles: 1,
    stage: 'redact',
    needsMoreEngine: true,
  },
};
