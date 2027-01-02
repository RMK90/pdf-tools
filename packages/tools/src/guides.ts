import { slugsOf } from './addresses/index.ts';
import { waitsWithNewSite } from './new-site.ts';
import type { GuideDefinition } from './types.ts';

export const guides: readonly GuideDefinition[] = [
  {
    id: 'pdf-metadata',
    slugs: slugsOf('guides/pdf-metadata'),
    tools: ['inspect', 'metadata', 'redact'],
    checked: '2026-12-29',
  },
  {
    id: 'arabic-text',
    slugs: slugsOf('guides/arabic-text'),
    tools: ['repair-arabic', 'pdf-to-text'],
    checked: '2026-12-30',
    stagingOnly: true,
  },
  {
    // The home page with "Open a file" leads to it beside its figures.
    id: 'how-we-test',
    slugs: slugsOf('guides/how-we-test'),
    tools: ['pdf-to-word', 'ocr'],
    checked: '2026-12-29',
    ...waitsWithNewSite,
  },
];

/** The guides that a build shows, as "publishedTools" does for tools. */
export function publishedGuides(
  all: readonly GuideDefinition[],
  siteEnv: 'development' | 'staging' | 'production',
): readonly GuideDefinition[] {
  return siteEnv === 'production' ? all.filter(({ stagingOnly }) => stagingOnly !== true) : all;
}
