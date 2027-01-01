import type { ToolDefinition } from '@pdf-tools/tools';

/** Test files that are named after a page of a tool. */
const pagesByFile: Readonly<Record<string, string>> = {
  'scan-to-word': 'pdf-to-word/scan',
  'scan-to-excel': 'pdf-to-excel/scan',
};

const namesIn = (tools: readonly ToolDefinition[]) =>
  tools.flatMap(({ id, variants = [] }) => [id, ...variants.map((one) => `${id}/${one.id}`)]);

/**
 * Whether an unsteady test can say something about what is public. Only the file says what a test is about:
 * "edit-pdf-reader.spec.ts" belongs to the tool "edit-pdf", the longest name that fits. It counts unless that tool,
 * or that page of a tool, waits on staging. So a file with any other name counts, and one of a public tool always.
 */
export function isAboutPublic(
  test: string,
  all: readonly ToolDefinition[],
  published: readonly ToolDefinition[],
): boolean {
  const file = /^(.+?)\.spec\.ts\b/.exec(test)?.[1] ?? '';
  const names = namesIn(all);
  const [tool] = names
    .filter((id) => file === id || file.startsWith(`${id}-`))
    .sort((a, b) => b.length - a.length);
  const name = pagesByFile[file] ?? tool;
  return name === undefined || !names.includes(name) || namesIn(published).includes(name);
}
