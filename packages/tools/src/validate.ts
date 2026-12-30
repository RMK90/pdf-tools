import { labelsFor, locales, type ToolContent } from '@pdf-tools/i18n';
import { optionFields, type OptionField } from './fields.ts';
import { legalPages } from './pages.ts';
import type { Slugs, ToolDefinition, VariantDefinition } from './types.ts';

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Lower-case or caseless letters, marks and digits, in words joined by single hyphens.
 * Leaves out spaces, reserved URL characters, tatweel and invisible direction marks.
 */
const SLUG = /^[\p{Ll}\p{Lo}\p{Mn}\p{Nd}]+(-[\p{Ll}\p{Lo}\p{Mn}\p{Nd}]+)*$/u;

/** Returns a line for each problem in the registry. */
export function findRegistryProblems(
  tools: readonly ToolDefinition[],
  content: Readonly<Record<string, ToolContent>>,
  languages: readonly string[] = Object.keys(locales),
): string[] {
  const problems = [...checkEntries('tool', '', [...legalPages, ...tools])];

  for (const tool of tools) {
    const variants = tool.variants ?? [];
    for (const [id, slugs, only] of [
      [tool.id, tool.slugs, content[tool.id]?.only] as const,
      ...variants.map(
        (variant) => [`${tool.id}/${variant.id}`, variant.slugs, variant.only] as const,
      ),
      ...tablesOf(variants).map(
        ({ id, slugs, only }) => [`${tool.id}/${id}`, slugs, only] as const,
      ),
    ]) {
      for (const locale of languages) {
        const isMeant = only === undefined || only.some((one) => one === locale);
        if (Object.hasOwn(slugs, locale) === isMeant) continue;
        problems.push(
          `${id} (${locale}): ${isMeant ? 'address is missing' : 'has an address, but is not for this language'}`,
        );
      }
    }
    const text = content[tool.id];
    problems.push(...checkEntries('variant', `${tool.id}/`, [...variants, ...tablesOf(variants)]));

    if (text === undefined) problems.push(`${tool.id}: page content is missing`);
    problems.push(
      ...checkRelated(tool, tools),
      ...checkOnward(tool, 'next tool', tool.next, tools, content),
      ...checkOnward(tool, 'tool before it', tool.before ?? [], tools, content),
    );
    problems.push(...checkOptions(tool, text));
    if (variants.length > 0 && tool.variantsAre === undefined) {
      problems.push(`${tool.id}: does not say what its variants are`);
    }
    for (const { id, options, only } of variants) {
      const known: readonly string[] = Object.keys(text?.page ?? {});
      for (const locale of known) {
        const isMeant = only === undefined || only.some((one) => one === locale);
        const isThere = Object.hasOwn(text?.variants[id] ?? {}, locale);
        if (isMeant && !isThere) {
          problems.push(`${tool.id}/${id} (${locale}): page content is missing`);
        } else if (isThere && !isMeant) {
          problems.push(`${tool.id}/${id} (${locale}): has content, but is not for this language`);
        }
      }
      const parsed = tool.options.safeParse(options);
      if (!parsed.success) {
        problems.push(`${tool.id}/${id}: options are invalid: ${parsed.error.message}`);
      }
    }
    for (const id of Object.keys(text?.variants ?? {})) {
      if (!variants.some((variant) => variant.id === id)) {
        problems.push(`${tool.id}/${id}: content has no variant`);
      }
    }
  }

  for (const id of Object.keys(content)) {
    if (!tools.some((tool) => tool.id === id)) problems.push(`${id}: content has no tool`);
  }
  return problems;
}

/** The pages of tables, which share the level of the variants and are in the languages of theirs. */
const tablesOf = (variants: readonly VariantDefinition[]) =>
  variants.flatMap(({ tables, only }) => (tables === undefined ? [] : [{ ...tables, only }]));

/** Links to other tools must lead somewhere. */
function checkRelated({ id, related }: ToolDefinition, tools: readonly ToolDefinition[]): string[] {
  return related.flatMap((other, at) => {
    const found = tools.find((tool) => tool.id === other);
    if (other === id) return [`${id}: cannot be related to itself`];
    if (related.indexOf(other) !== at) return [`${id}: related tool "${other}" is repeated`];
    if (found === undefined) return [`${id}: related tool "${other}" does not exist`];
    if (found.noindex === true) return [`${id}: related tool "${other}" is kept out of search`];
    return [];
  });
}

/** A result, or a file that needs another tool first, goes on only to tools that exist. */
function checkOnward(
  { id }: ToolDefinition,
  where: 'next tool' | 'tool before it',
  others: readonly string[],
  tools: readonly ToolDefinition[],
  content: Readonly<Record<string, ToolContent>>,
): string[] {
  return others.flatMap((other, at) => {
    if (other === id) return [`${id}: cannot be next to itself`];
    if (others.indexOf(other) !== at) return [`${id}: ${where} "${other}" is repeated`];
    const isThere = tools.some((tool) => tool.id === other);
    if (!isThere) return [`${id}: ${where} "${other}" does not exist`];
    // The frame has one list of tools for every language, and would find no name for this one.
    const only = content[other]?.only;
    const isEverywhere =
      only === undefined || content[id]?.only?.every((one) => only.includes(one));
    return isEverywhere === true
      ? []
      : [`${id}: ${where} "${other}" is not there in every language`];
  });
}

/** Every option needs a control in the options panel, and a text in every locale. */
function checkOptions(tool: ToolDefinition, content: ToolContent | undefined): string[] {
  let fields: OptionField[];
  try {
    fields = optionFields(tool.options);
  } catch (error) {
    return [`${tool.id}: ${error instanceof Error ? error.message : String(error)}`];
  }
  const isMissing = (text: string | undefined) => text === undefined || text.trim() === '';
  const conditions = Object.entries(tool.shownWhen ?? {}).flatMap(([name, { option, is }]) => {
    if (!fields.some((field) => field.name === name))
      return [`option "${name}" is shown when, but does not exist`];
    const other = fields.find((field) => field.name === option);
    if (other?.type !== 'choice')
      return [`option "${name}" is shown when "${option}", which is not a choice`];
    return [is]
      .flat()
      .filter((value) => !other.choices.includes(value))
      .map(
        (value) =>
          `option "${name}" is shown when "${option}" is "${value}", which is not one of its choices`,
      );
  });

  const folded = (tool.moreOptions ?? [])
    .filter((name) => !fields.some((field) => field.name === name))
    .map((name) => `option "${name}" is folded away, but does not exist`);

  const texts = Object.entries(content?.labels ?? {}).flatMap(([locale, labels]) => {
    const { options } = labelsFor(
      labels,
      fields.map(({ name }) => name),
    );
    const problems = fields.flatMap((field) => {
      const text = options[field.name];
      if (isMissing(text?.label)) return [`option "${field.name}" has no text`];
      const choices = field.type === 'choice' ? field.choices : [];
      const hints = text?.hints;
      return [
        ...choices
          .filter((choice) => isMissing(text?.choices?.[choice]))
          .map((choice) => `option "${field.name}": choice "${choice}" has no text`),
        ...(hints === undefined ? [] : choices)
          .filter((choice) => isMissing(hints?.[choice]))
          .map((choice) => `option "${field.name}": choice "${choice}" has no hint`),
      ];
    });
    const unknown = Object.keys(options)
      .filter((name) => !fields.some((field) => field.name === name))
      .map((name) => `text "${name}" belongs to no option`);
    return [...problems, ...unknown].map((problem) => `${tool.id} (${locale}): ${problem}`);
  });
  return [...[...conditions, ...folded].map((problem) => `${tool.id}: ${problem}`), ...texts];
}

/** Checks ids and slugs of entries that share one URL level. */
function checkEntries(
  kind: string,
  prefix: string,
  entries: readonly { readonly id: string; readonly slugs: Slugs }[],
): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();

  for (const { id, slugs } of entries) {
    if (!ID.test(id)) problems.push(`${kind} id "${id}" must be lower-case words with hyphens`);
    if (seen.has(id)) problems.push(`${kind} id "${id}" is repeated`);
    seen.add(id);

    for (const [locale, slug] of Object.entries(slugs)) {
      const name = `${prefix}${id} (${locale}): slug "${slug}"`;
      if (!SLUG.test(slug) || slug !== slug.normalize('NFC')) {
        problems.push(`${name} must be NFC letters and digits joined by single hyphens`);
      }
      const key = `${locale}/${slug}`;
      if (seen.has(key)) problems.push(`${name} is repeated`);
      seen.add(key);
    }
  }
  return problems;
}
