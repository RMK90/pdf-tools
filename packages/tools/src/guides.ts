import { slugsOf } from './addresses/index.ts';
import type { GuideDefinition } from './types.ts';

export const guides: readonly GuideDefinition[] = [
  {
    id: 'pdf-metadata',
    slugs: slugsOf('guides/pdf-metadata'),
    tools: ['inspect', 'metadata', 'redact'],
    checked: '2026-12-29',
    stagingOnly: true,
  },
];

/** The guides that a build shows, as "publishedTools" does for tools. */
export function publishedGuides(
  all: readonly GuideDefinition[],
  siteEnv: 'development' | 'staging' | 'production',
): readonly GuideDefinition[] {
  return siteEnv === 'production' ? all.filter(({ stagingOnly }) => stagingOnly !== true) : all;
}
