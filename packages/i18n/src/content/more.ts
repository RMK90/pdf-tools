import type { PageContent, ToolLabels } from './types.ts';

/** Whether a build has the option that these texts belong to. */
const isMeant = ({ more }: ToolLabels, options: readonly string[]) =>
  more !== undefined && options.includes(more.option);

/**
 * What a tool says in a build with these options: the texts of one that waits on staging are among its
 * labels, or nowhere.
 */
export function labelsFor(labels: ToolLabels, options: readonly string[]): ToolLabels {
  const { more, ...own } = labels;
  if (more === undefined || !isMeant(labels, options)) return own;
  return {
    ...own,
    options: { ...own.options, ...more.options },
    says: { ...own.says, ...more.says },
  };
}

/** The same for the page of the tool. */
export const pageFor = (
  page: PageContent,
  labels: ToolLabels,
  options: readonly string[],
): PageContent => (isMeant(labels, options) ? { ...page, ...labels.more?.page } : page);
