import {
  labelsFor,
  locales,
  type Locale,
  type ToolContent,
  type ToolLabels,
} from '@pdf-tools/i18n';
import { optionFields, optionNames, type OptionField } from './fields.ts';
import { iconOf, type ToolIcon } from './icons.ts';
import type { IdPhotoStart, ToolDefinition, VariantDefinition } from './types.ts';

/** What the tool frame knows about a tool. Plain data, written into its script by the build. */
export interface FrameTool extends Pick<
  ToolDefinition,
  'id' | 'accepts' | 'multiFile' | 'next' | 'before' | 'limits' | 'run'
> {
  readonly fields: readonly OptionField[];
  /** The options each exact-need page starts with, by variant id. */
  readonly variants: Readonly<Record<string, PresetValues>>;
  /** The pages that crop for a document or a form, by variant id: where they begin, and what follows. */
  readonly idPhotos?: Readonly<Record<string, IdPhotoStart & { readonly next: readonly string[] }>>;
  /** The pages that read scans, by variant id. With one, every page of the tool can. */
  readonly scans?: readonly string[];
  /** Of a tool that another one leads to, for the button that does. */
  readonly icon?: ToolIcon;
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

export function frameTools(
  tools: readonly ToolDefinition[],
  siteLocales: readonly Locale[],
): FrameTool[] {
  const following = new Set(
    tools.flatMap(({ next, variants = [] }) => [
      ...next,
      ...variants.flatMap((variant) => variant.next ?? []),
    ]),
  );
  return tools
    .filter((tool) => tool.tier === 1)
    .map(
      ({
        id,
        accepts,
        multiFile,
        next,
        before,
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
        ...(before === undefined ? {} : { before }),
        limits,
        run,
        fields: optionFields(options).map((every) => {
          const field = inLanguages(every, siteLocales);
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
        ...(variants.some(({ idPhoto }) => idPhoto !== undefined)
          ? {
              idPhotos: Object.fromEntries(
                variants.flatMap(({ id: page, idPhoto, next: onward = next }) =>
                  idPhoto === undefined ? [] : [[page, { ...idPhoto, next: onward }]],
                ),
              ),
            }
          : {}),
        ...(readsScans(variants)
          ? { scans: variants.filter(isForScans).map((one) => one.id) }
          : {}),
        ...(following.has(id) ? { icon: iconOf(id) } : {}),
      }),
    );
}

const isForScans = ({ readsScans: reads }: VariantDefinition) => reads !== undefined;
const readsScans = (variants: readonly VariantDefinition[] = []) => variants.some(isForScans);

/** What the tool says of scans in this build: its own sentences, and those of its page for them. */
function scansOf(
  { variants = [] }: ToolDefinition,
  own: ToolLabels['scans'],
  pages: ToolContent<Locale>['variants'],
  locale: Locale,
): ToolLabels['scans'] {
  const here = variants
    .filter(isForScans)
    .map(({ id }) => pages[id]?.[locale]?.scans)
    .find((some) => some !== undefined);
  return own === undefined && here === undefined ? undefined : { ...own, ...here };
}

/**
 * Leaves the languages of the build in the options that name them: "words-en" and so on, and
 * "language". The latter is a question only when two languages run the same way. Otherwise the
 * direction of the document answers it.
 */
function inLanguages(field: OptionField, siteLocales: readonly Locale[]): OptionField {
  if (field.type !== 'choice') return field;
  const known = (choice: string) => siteLocales.some((locale) => locale === choice);
  if (field.name !== 'language') {
    const isKept = (choice: string) =>
      !choice.startsWith('words-') || known(choice.slice('words-'.length));
    return {
      ...field,
      choices: field.choices.filter(isKept),
      ...(field.choices.some((choice) => choice.startsWith('words-'))
        ? { isByLanguage: true as const }
        : {}),
    };
  }
  const directions = new Set(siteLocales.map((locale) => locales[locale].dir));
  return {
    ...field,
    choices: field.choices.filter(known),
    isByLanguage: true,
    ...(directions.size === siteLocales.length ? { isHidden: true as const } : {}),
  };
}

/** The texts of the tools in the frame, by tool id. What is said about scans, only where they are read. */
export function frameTexts(
  tools: readonly ToolDefinition[],
  content: Readonly<Record<string, ToolContent<Locale>>>,
  locale: Locale,
): Record<string, FrameText> {
  const readers = new Set(tools.filter(({ run }) => run.recognises).map(({ id }) => id));
  return Object.fromEntries(
    tools
      .filter(({ tier, id }) => tier === 1 && (content[id]?.only?.includes(locale) ?? true))
      .map((tool) => {
        const { id, variants, before = [] } = tool;
        const text = content[id];
        if (text === undefined) throw new Error(`No content for tool "${id}"`);
        const { h1, description } = text.page[locale];
        const { name } = text;
        const { scans: own, ...labels } = labelsFor(text.labels[locale], optionNames(tool));
        const scans = scansOf(tool, own, text.variants, locale);
        const hasReader = readsScans(variants) || before.some((other) => readers.has(other));
        const all = scans !== undefined && hasReader ? { ...labels, scans } : labels;
        return [id, { h1, name: name[locale], description, labels: all }];
      }),
  );
}
