/** What people come for, in the order of the home page. */
export const groups = ['organise', 'convert', 'optimise', 'protect', 'sign', 'edit'] as const;
export type ToolGroup = (typeof groups)[number];

/** The tools of each group, in the order given. Groups without tools are left out. */
export function groupTools<Tool extends { readonly group: ToolGroup }>(
  tools: readonly Tool[],
): { readonly group: ToolGroup; readonly tools: readonly Tool[] }[] {
  return groups
    .map((group) => ({ group, tools: tools.filter((tool) => tool.group === group) }))
    .filter(({ tools: inside }) => inside.length > 0);
}
