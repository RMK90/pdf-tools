import type { PageContent, ToolContent } from '@pdf-tools/i18n';
import { z } from 'zod';
import type { ToolDefinition } from './types.ts';

export const tool = (overrides: Partial<ToolDefinition> = {}): ToolDefinition => ({
  id: 'merge',
  tier: 1,
  phase: 1,
  slugs: { en: 'merge-pdf', ar: 'دمج-الملفات' },
  accepts: ['application/pdf'],
  multiFile: true,
  options: z.strictObject({ level: z.number().optional() }),
  limits: { maxBytes: 1 },
  run: { kind: 'stub' },
  ...overrides,
});

const page: PageContent = {
  title: 'T',
  description: 'D',
  h1: 'H',
  intro: 'I',
  howTo: ['S'],
  faq: [{ question: 'Q', answer: 'A' }],
};

export const content = (...variants: string[]): ToolContent => ({
  page: { en: page, ar: page },
  variants: Object.fromEntries(variants.map((id) => [id, { en: page, ar: page }])),
});
