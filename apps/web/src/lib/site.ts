import { loadSiteConfig } from '@pdf-tools/config';
import { sourceRevision } from '@pdf-tools/config/revision';
import { isLocale, toolContent, type Locale, type PageContent } from '@pdf-tools/i18n';
import { buildPages, tools, type Page } from '@pdf-tools/tools';

export const config = loadSiteConfig(process.env);

export const siteLocales = config.locales.map(toLocale);
export const defaultLocale = toLocale(config.defaultLocale);
export const pages = buildPages(tools, siteLocales);

export const revision = sourceRevision(config);
export const sourceUrl = `${config.source.repository}/tree/${revision}`;

/** Absolute, percent-encoded URL on the shell origin. */
export function absoluteUrl(path: string): string {
  return new URL(path, config.origins.shell).href;
}

/** The frame document of a tool page: on the tool origin, at the same path. */
export function frameUrl({ path }: Page): string {
  return new URL(path, config.origins.tool).href;
}

/** Text of a tool or variant page. The registry check guarantees that it exists. */
export function contentOf({ id, locale, tool, variant }: Page): PageContent {
  const content = toolContent[tool?.id ?? ''];
  const text = variant ? content?.variants[variant.id] : content?.page;
  if (text === undefined) throw new Error(`No content for page "${id}"`);
  return text[locale];
}

/** The line on the card of a tool on the home page. */
export function summaryOf({ id, locale, tool }: Page): string {
  const summary = toolContent[tool?.id ?? '']?.summary[locale];
  if (summary === undefined) throw new Error(`No summary for page "${id}"`);
  return summary;
}

/** Where people may want to go next. From a page for an exact need, first the tool itself. */
export function relatedPages({ tool, variant, locale }: Page): Page[] {
  const ids = [...(variant && tool ? [tool.id] : []), ...(tool?.related ?? [])];
  return ids.map((id) => {
    const found = pages.find((page) => page.id === id && page.locale === locale);
    if (found === undefined) throw new Error(`No page for the related tool "${id}"`);
    return found;
  });
}

function toLocale(value: string): Locale {
  if (!isLocale(value)) throw new Error(`Locale "${value}" has no catalogue in packages/i18n`);
  return value;
}
