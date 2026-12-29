import type { Locale } from '@pdf-tools/i18n';
import type { LegalId } from '@pdf-tools/i18n';
import { slugsOf } from './addresses/index.ts';
import type { GuideDefinition, Slugs, ToolDefinition, VariantDefinition } from './types.ts';

export interface Page {
  /** The same for every locale of a page: "home", a tool id, "tool/variant", "tool/tables", "guides", "guides/guide", or a legal page. */
  readonly id: string;
  readonly locale: Locale;
  /** Unencoded path with a leading and trailing slash. */
  readonly path: string;
  /** Path of the same page in every built locale that has it, this one included. */
  readonly alternates: Readonly<Partial<Record<Locale, string>>>;
  readonly indexable: boolean;
  readonly tool?: ToolDefinition;
  readonly variant?: VariantDefinition;
  /** Set on a page of tables: the page of a tool that they belong to. */
  readonly tablesOf?: VariantDefinition;
  readonly legal?: LegalId;
  readonly guide?: GuideDefinition;
  /** Set on the page that lists the guides. */
  readonly isGuideList?: true;
}

/**
 * Pages about the site itself. Every page links to them. The privacy page and the terms exist only in
 * the languages of "legalLocales" (D-152).
 */
export const legalPages: readonly { readonly id: LegalId; readonly slugs: Slugs }[] = [
  { id: 'privacy', slugs: slugsOf('privacy') },
  { id: 'terms', slugs: slugsOf('terms') },
  { id: 'about', slugs: slugsOf('about') },
];

const guideList = slugsOf('guides');

/** Lists every page of the site. Routes, links, the sitemap and tests all come from this list. */
export function buildPages(
  tools: readonly ToolDefinition[],
  locales: readonly Locale[],
  guides: readonly GuideDefinition[] = [],
): Page[] {
  /** A tool as a language shows it: it leads only to tools that this language has. */
  const known = new Map<string, ToolDefinition>();
  const toolIn = (tool: ToolDefinition, locale: Locale): ToolDefinition => {
    const isThere = (id: string) =>
      tools.find((other) => other.id === id)?.slugs[locale] !== undefined;
    if (tool.related.every(isThere)) return tool;
    const key = `${locale}/${tool.id}`;
    const own = known.get(key) ?? { ...tool, related: tool.related.filter(isThere) };
    known.set(key, own);
    return own;
  };
  const inEveryLocale = (
    page: Omit<Page, 'locale' | 'path' | 'alternates'>,
    ...slugs: readonly Slugs[]
  ): Page[] => {
    const pathIn = (locale: Locale) =>
      `/${[locale, ...slugs.map((slug) => slug[locale])].join('/')}/`;
    const built = locales.filter((locale) => slugs.every((slug) => slug[locale] !== undefined));
    const alternates = Object.fromEntries(built.map((locale) => [locale, pathIn(locale)]));
    return built.map((locale) => ({
      ...page,
      ...(page.tool === undefined ? {} : { tool: toolIn(page.tool, locale) }),
      locale,
      path: pathIn(locale),
      alternates,
    }));
  };

  return [
    ...inEveryLocale({ id: 'home', indexable: true }),
    ...tools.flatMap((tool) => {
      const indexable = tool.noindex !== true;
      return [
        ...inEveryLocale({ id: tool.id, indexable, tool }, tool.slugs),
        ...(tool.variants ?? []).flatMap((variant) => [
          ...inEveryLocale(
            { id: `${tool.id}/${variant.id}`, indexable, tool, variant },
            tool.slugs,
            variant.slugs,
          ),
          ...(variant.tables === undefined
            ? []
            : inEveryLocale(
                { id: `${tool.id}/${variant.tables.id}`, indexable, tablesOf: variant },
                tool.slugs,
                variant.tables.slugs,
              )),
        ]),
      ];
    }),
    ...(guides.length === 0
      ? []
      : inEveryLocale({ id: 'guides', indexable: true, isGuideList: true }, guideList)),
    ...guides.flatMap((guide) =>
      inEveryLocale({ id: `guides/${guide.id}`, indexable: true, guide }, guideList, guide.slugs),
    ),
    ...legalPages.flatMap(({ id, slugs }) =>
      inEveryLocale({ id, indexable: true, legal: id }, slugs),
    ),
  ];
}
