import { z } from 'zod';
import { taskOf } from './groups.ts';
import { hasNewHome } from './new-site.ts';
import type { ToolDefinition } from './types.ts';

/**
 * The tools that a build shows. Those with "stagingOnly", and pages of a tool with it, are not in the
 * build of the public site. Where the new home page is, each tool has its group by task.
 */
export function publishedTools(
  tools: readonly ToolDefinition[],
  siteEnv: 'development' | 'staging' | 'production',
): readonly ToolDefinition[] {
  if (hasNewHome(siteEnv)) tools = tools.map((tool) => ({ ...tool, group: taskOf(tool.id) }));
  if (siteEnv !== 'production') return tools;
  const hidden = new Set(tools.filter(({ stagingOnly }) => stagingOnly).map(({ id }) => id));
  // A page that reads scans has its sentences from the tool that does.
  const canRead = tools.some(({ id, run }) => run.recognises === true && !hidden.has(id));
  return tools
    .filter(({ id }) => !hidden.has(id))
    .map(({ variants, variantsAre, waitingOptions = [], ...tool }) => {
      const shown = (variants ?? []).filter(
        ({ stagingOnly, readsScans }) =>
          stagingOnly !== true && (readsScans === undefined || canRead),
      );
      return {
        ...tool,
        options: withoutOptions(tool.options, waitingOptions),
        ...(variants === undefined || shown.length === 0
          ? {}
          : { variants: shown, ...(variantsAre === undefined ? {} : { variantsAre }) }),
        related: tool.related.filter((id) => !hidden.has(id)),
        next: tool.next.filter((id) => !hidden.has(id)),
        ...(tool.before && { before: tool.before.filter((id) => !hidden.has(id)) }),
      };
    });
}

/** Whether a build looks for the tables of scanned pages, for an Excel file and with it for a Word file. */
export const findsScannedTables = (tools: readonly ToolDefinition[]): boolean =>
  tools.some(
    ({ run, variants = [] }) =>
      run.operation === 'pdf-to-excel' && variants.some(({ readsScans }) => readsScans),
  );

const withoutOptions = (options: z.ZodType, names: readonly string[]): z.ZodType =>
  options instanceof z.ZodObject && names.length > 0
    ? z.strictObject(
        Object.fromEntries(Object.entries(options.shape).filter(([name]) => !names.includes(name))),
      )
    : options;
