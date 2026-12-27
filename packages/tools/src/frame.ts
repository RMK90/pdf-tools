import type { Locale, ToolContent, ToolLabels } from '@pdf-tools/i18n';
import { optionFields, type OptionField } from './fields.ts';
import type { ToolDefinition } from './types.ts';

/** What the tool frame knows about a tool. Plain data, written into its script by the build. */
export interface FrameTool extends Pick<
  ToolDefinition,
  'id' | 'accepts' | 'multiFile' | 'next' | 'limits' | 'run'
> {
  readonly fields: readonly OptionField[];
  /** The options each exact-need page starts with, by variant id. */
  readonly variants: Readonly<Record<string, PresetValues>>;
}

/** Option values as an exact-need page sets them. Checked against the schema by the registry. */
export type PresetValues = Readonly<Record<string, string | number | boolean>>;

/** What the frame says about a tool, in the one language that it loads. */
export interface FrameText {
  readonly h1: string;
  /** For a button that leads to the tool from another one. */
  readonly name: string;
  readonly description: string;
  readonly labels: ToolLabels;
}

export function frameTools(tools: readonly ToolDefinition[]): FrameTool[] {
  return tools
    .filter((tool) => tool.tier === 1)
    .map(
      ({
        id,
        accepts,
        multiFile,
        next,
        limits,
        run,
        options,
        shownWhen = {},
        moreOptions = [],
        variants = [],
      }) => ({
        id,
        accepts,
        multiFile,
        next,
        limits,
        run,
        fields: optionFields(options).map((field) => {
          const condition = shownWhen[field.name];
          return {
            ...field,
            ...(condition === undefined ? {} : { shownWhen: condition }),
            ...(moreOptions.includes(field.name) ? { isExtra: true as const } : {}),
          };
        }),
        variants: Object.fromEntries(
          variants.map((variant) => [variant.id, variant.options as PresetValues]),
        ),
      }),
    );
}

/** The texts of the tools in the frame, by tool id. */
export function frameTexts(
  tools: readonly ToolDefinition[],
  content: Readonly<Record<string, ToolContent<Locale>>>,
  locale: Locale,
): Record<string, FrameText> {
  return Object.fromEntries(
    tools
      .filter(({ tier }) => tier === 1)
      .map(({ id }) => {
        const text = content[id];
        if (text === undefined) throw new Error(`No content for tool "${id}"`);
        const { h1, description } = text.page[locale];
        const { name, labels } = text;
        return [id, { h1, name: name[locale], description, labels: labels[locale] }];
      }),
  );
}
