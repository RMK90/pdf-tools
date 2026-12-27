import type { Locale, ToolContent, ToolLabels } from '@pdf-tools/i18n';
import { optionFields, type OptionField } from './fields.ts';
import type { ToolDefinition } from './types.ts';

/** What the tool frame knows about a tool. Plain data, written into its script by the build. */
export interface FrameTool extends Pick<
  ToolDefinition,
  'id' | 'slugs' | 'accepts' | 'multiFile' | 'next' | 'limits' | 'run'
> {
  readonly fields: readonly OptionField[];
  /** The options each exact-need page starts with, by variant id. */
  readonly variants: Readonly<Record<string, PresetValues>>;
  readonly text: Readonly<Partial<Record<Locale, FrameText>>>;
}

/** Option values as an exact-need page sets them. Checked against the schema by the registry. */
export type PresetValues = Readonly<Record<string, string | number | boolean>>;

export interface FrameText {
  readonly h1: string;
  /** For a button that leads to the tool from another one. */
  readonly name: string;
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
    .map(
      ({
        id,
        slugs,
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
        slugs,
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
        text: Object.fromEntries(
          locales.map((locale) => {
            const text = content[id];
            if (text === undefined) throw new Error(`No content for tool "${id}"`);
            const { h1, description } = text.page[locale];
            return [
              locale,
              {
                h1,
                name: text.name[locale],
                description,
                labels: text.labels[locale],
              } satisfies FrameText,
            ];
          }),
        ),
      }),
    );
}
