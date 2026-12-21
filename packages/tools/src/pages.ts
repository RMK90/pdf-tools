import type { Locale } from '@pdf-tools/i18n';
import type { Slugs, ToolDefinition, VariantDefinition } from './types.ts';

export interface Page {
  /** The same for every locale of a page: "home", a tool id, or "tool/variant". */
  readonly id: string;
  readonly locale: Locale;
  /** Unencoded path with a leading and trailing slash. */
  readonly path: string;
  /** Path of the same page in every built locale, this one included. */
  readonly alternates: Readonly<Partial<Record<Locale, string>>>;
  readonly indexable: boolean;
  readonly tool?: ToolDefinition;
  readonly variant?: VariantDefinition;
}

/** Lists every page of the site. Routes, links, the sitemap and tests all come from this list. */
export function buildPages(tools: readonly ToolDefinition[], locales: readonly Locale[]): Page[] {
  const inEveryLocale = (
    page: Omit<Page, 'locale' | 'path' | 'alternates'>,
    ...slugs: readonly Slugs[]
  ): Page[] => {
    const pathIn = (locale: Locale) =>
      `/${[locale, ...slugs.map((slug) => slug[locale])].join('/')}/`;
    const alternates = Object.fromEntries(locales.map((locale) => [locale, pathIn(locale)]));
    return locales.map((locale) => ({ ...page, locale, path: pathIn(locale), alternates }));
  };

  return [
    ...inEveryLocale({ id: 'home', indexable: true }),
    ...tools.flatMap((tool) => {
      const indexable = tool.noindex !== true;
      return [
        ...inEveryLocale({ id: tool.id, indexable, tool }, tool.slugs),
        ...(tool.variants ?? []).flatMap((variant) =>
          inEveryLocale(
            { id: `${tool.id}/${variant.id}`, indexable, tool, variant },
            tool.slugs,
            variant.slugs,
          ),
        ),
      ];
    }),
  ];
}
