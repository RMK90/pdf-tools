import type { Locale, ToolContent } from '@pdf-tools/i18n';
import { iconOf, pageIcons, type ToolIcon } from './icons.ts';
import { openIds, openVariants } from './open-file.ts';
import type { ToolDefinition } from './types.ts';

/** A tool as the card "Open a file" shows it. The same shape as "OpenTool" in packages/ui. */
export interface OpenToolText {
  readonly id: string;
  readonly name: string;
  readonly summary: string;
  readonly icon: ToolIcon;
  readonly group: string;
}

/** The tools that the card can lead to in a language, for the build of the frame. */
export function openTexts(
  tools: readonly ToolDefinition[],
  content: Readonly<Record<string, ToolContent>>,
  locale: Locale,
  /** Shorter names than the headings of the pages, by id. */
  names: Readonly<Record<string, string>> = {},
): OpenToolText[] {
  return openIds.flatMap((id) => {
    const own = openVariants[id];
    const tool = tools.find((one) => one.id === (own?.tool ?? id));
    const text = content[tool?.id ?? ''];
    if (tool === undefined || text === undefined) return [];
    const page = own === undefined ? undefined : text.variants[own.variant]?.[locale];
    if (own !== undefined && page === undefined) return [];
    const name = names[id] ?? (own?.isNamed === true ? page?.h1 : text.name[locale]);
    const summary = (own?.isNamed === true ? page?.summary : undefined) ?? text.summary[locale];
    // Some tools are written in some languages alone, and have empty texts in the others.
    if (!name || !summary) return [];
    const icon = iconOf(id in pageIcons ? id : tool.id);
    return [{ id, name, summary, icon, group: tool.group }];
  });
}
