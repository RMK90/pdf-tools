import type { ToolDefinition } from './types.ts';

/** The tools that a build shows. Those with "stagingOnly" are not in the build of the public site. */
export function publishedTools(
  tools: readonly ToolDefinition[],
  siteEnv: 'development' | 'staging' | 'production',
): readonly ToolDefinition[] {
  if (siteEnv !== 'production') return tools;
  const hidden = new Set(tools.filter(({ stagingOnly }) => stagingOnly).map(({ id }) => id));
  return tools
    .filter(({ id }) => !hidden.has(id))
    .map((tool) => ({
      ...tool,
      related: tool.related.filter((id) => !hidden.has(id)),
      next: tool.next.filter((id) => !hidden.has(id)),
    }));
}
