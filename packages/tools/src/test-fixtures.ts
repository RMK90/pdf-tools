import type { PageContent, ToolContent, ToolLabels } from '@pdf-tools/i18n';
import { z } from 'zod';
import type { ToolDefinition } from './types.ts';

export const tool = (overrides: Partial<ToolDefinition> = {}): ToolDefinition => ({
  id: 'merge',
  tier: 1,
  phase: 1,
  group: 'organise',
  related: [],
  next: [],
  slugs: { en: 'merge-pdf', ar: 'دمج-الملفات' },
  accepts: ['application/pdf'],
  multiFile: true,
  variantsAre: 'sizes',
  options: z.strictObject({ level: z.number().min(1).max(9).default(5) }),
  limits: { maxBytes: 1 },
  run: { kind: 'browser', operation: 'merge', minFiles: 2 },
  ...overrides,
});

const page: PageContent = {
  title: 'T',
  description: 'D',
  h1: 'H',
  intro: 'I',
  howTo: ['S'],
  faq: [{ question: 'Q', answer: 'A' }],
  goodToKnow: ['F'],
};

const labels: ToolLabels = { start: 'S', working: 'W', done: 'D', options: {} };

export const content = (...variants: string[]): ToolContent => ({
  page: { en: page, ar: page },
  labels: { en: labels, ar: labels },
  name: { en: 'Thing', ar: 'شيء' },
  summary: { en: 'Does a thing.', ar: 'يفعل شيئًا.' },
  keywords: { en: ['thing'], ar: ['شيء'] },
  variants: Object.fromEntries(variants.map((id) => [id, { en: page, ar: page }])),
});
