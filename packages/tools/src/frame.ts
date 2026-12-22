import type { Locale, ToolContent, ToolLabels } from '@pdf-tools/i18n';
import { optionFields, type OptionField } from './fields.ts';
import type { ToolDefinition } from './types.ts';

/** What the tool frame knows about a tool. Plain data, written into its script by the build. */
export interface FrameTool extends Pick<
  ToolDefinition,
  'id' | 'slugs' | 'accepts' | 'multiFile' | 'limits' | 'run'
> {
  readonly fields: readonly OptionField[];
  readonly text: Readonly<Partial<Record<Locale, FrameText>>>;
}

export interface FrameText {
  readonly h1: string;
  readonly description: string;
  readonly labels: ToolLabels;
}

export function frameTools(
  tools: readonly ToolDefinition[],
  content: Readonly<Record<string, ToolContent<Locale>>>,
  locales: readonly Locale[],
): FrameTool[] {
  return tools
    .filter((tool) => tool.tier === 1)
    .map(({ id, slugs, accepts, multiFile, limits, run, options, shownWhen = {} }) => ({
      id,
      slugs,
      accepts,
      multiFile,
      limits,
      run,
      fields: optionFields(options).map((field) => {
        const condition = shownWhen[field.name];
        return condition === undefined ? field : { ...field, shownWhen: condition };
      }),
      text: Object.fromEntries(
        locales.map((locale) => {
          const text = content[id];
          if (text === undefined) throw new Error(`No content for tool "${id}"`);
          const { h1, description } = text.page[locale];
          return [locale, { h1, description, labels: text.labels[locale] } satisfies FrameText];
        }),
      ),
    }));
}
