import type { ToolDefinition } from './types.ts';

/**
 * The tools that a build shows. Those with "stagingOnly", and pages of a tool with it, are not in the
 * build of the public site.
 */
export function publishedTools(
  tools: readonly ToolDefinition[],
  siteEnv: 'development' | 'staging' | 'production',
): readonly ToolDefinition[] {
  if (siteEnv !== 'production') return tools;
  const hidden = new Set(tools.filter(({ stagingOnly }) => stagingOnly).map(({ id }) => id));
  return tools
    .filter(({ id }) => !hidden.has(id))
    .map(({ variants, variantsAre, ...tool }) => {
      const shown = variants?.filter(({ stagingOnly }) => stagingOnly !== true) ?? [];
      return {
        ...tool,
        ...(variants === undefined || shown.length === 0
          ? {}
          : { variants: shown, ...(variantsAre === undefined ? {} : { variantsAre }) }),
        related: tool.related.filter((id) => !hidden.has(id)),
        next: tool.next.filter((id) => !hidden.has(id)),
        ...(tool.before && { before: tool.before.filter((id) => !hidden.has(id)) }),
      };
    });
}
