/** What people come for, in the order of the home page that the public site has today. */
export const groups = ['organise', 'convert', 'optimise', 'protect', 'sign', 'edit'] as const;
/** The home page by task has two groups more. */
export type ToolGroup = (typeof groups)[number] | 'images' | 'files';

/**
 * The home page by task: its groups and the tools in each, in their order, as the design of January 2027 has
 * them. Six of the ids are those of today's groups, with other names on the page, so that an address such as
 * "#group-sign" leads to the same kind of tools in both.
 */
export const tasks: readonly { readonly group: ToolGroup; readonly tools: readonly string[] }[] = [
  // "Edit and sign"
  { group: 'sign', tools: ['edit-pdf', 'sign', 'fill-form', 'add-text', 'flatten'] },
  {
    group: 'convert',
    tools: [
      'pdf-to-word',
      'pdf-to-excel',
      'ocr',
      'pdf-to-text',
      'pdf-to-images',
      'images-to-pdf',
      'repair-arabic',
    ],
  },
  {
    group: 'organise',
    tools: [
      'merge',
      'split',
      'extract-pages',
      'delete-pages',
      'reorder',
      'rotate',
      'crop',
      'compare',
    ],
  },
  // "Privacy"
  { group: 'protect', tools: ['inspect', 'redact', 'metadata', 'protect', 'unlock'] },
  // "Numbers and marks"
  { group: 'edit', tools: ['watermark', 'page-numbers', 'header-footer', 'bates'] },
  { group: 'optimise', tools: ['compress', 'compress-to-size'] },
  { group: 'images', tools: ['convert-image', 'compress-image', 'resize-image', 'crop-image'] },
  { group: 'files', tools: ['zip', 'unzip', 'repair'] },
];

/** The group by task that a tool belongs to. */
export function taskOf(id: string): ToolGroup {
  const found = tasks.find(({ tools }) => tools.includes(id));
  if (found === undefined) throw new Error(`The tool "${id}" is in no group by task`);
  return found.group;
}

/** The tools of each group, in the order given. Groups without tools are left out. */
export function groupTools<Tool extends { readonly group: ToolGroup }>(
  tools: readonly Tool[],
): { readonly group: ToolGroup; readonly tools: readonly Tool[] }[] {
  return inGroups(groups, tools);
}

/** The same by task: groups and tools in the order of "tasks". A card says the tool that it belongs to. */
export function groupByTask<Tool extends { readonly group: ToolGroup }>(
  tools: readonly Tool[],
  idOf: (tool: Tool) => string,
): { readonly group: ToolGroup; readonly tools: readonly Tool[] }[] {
  const order = tasks.flatMap((task) => task.tools);
  const sorted = tools.toSorted((a, b) => order.indexOf(idOf(a)) - order.indexOf(idOf(b)));
  return inGroups(
    tasks.map(({ group }) => group),
    sorted,
  );
}

const inGroups = <Tool extends { readonly group: ToolGroup }>(
  order: readonly ToolGroup[],
  tools: readonly Tool[],
) =>
  order
    .map((group) => ({ group, tools: tools.filter((tool) => tool.group === group) }))
    .filter(({ tools: inside }) => inside.length > 0);
