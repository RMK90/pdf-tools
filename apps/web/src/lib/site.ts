import { loadSiteConfig, privacyFacts } from '@pdf-tools/config';
import { sourceRevision } from '@pdf-tools/config/revision';
import {
  isLocale,
  statedPrivacyFacts,
  toolContent,
  type LegalId,
  type Locale,
  type PageContent,
} from '@pdf-tools/i18n';
import { searchable } from './search.ts';
import { privacyDrift } from './privacy.ts';
import { buildPages, tools, type Page } from '@pdf-tools/tools';

export const config = loadSiteConfig(process.env);

export const siteLocales = config.locales.map(toLocale);
export const defaultLocale = toLocale(config.defaultLocale);
export const pages = buildPages(tools, siteLocales);

export const revision = sourceRevision(config);
export const sourceUrl = `${config.source.repository}/tree/${revision}`;

/** What is true of this build. The privacy page carries it, for the checks of a deployment. */
export const facts = privacyFacts(
  config,
  tools.map(({ tier }) => tier),
);
const drift = privacyDrift(statedPrivacyFacts, facts, config.siteEnv);
if (drift.length > 0) {
  throw new Error(`The privacy page is not true of this build\n${drift.join('\n')}`);
}

/** Absolute, percent-encoded URL on the shell origin. */
export function absoluteUrl(path: string): string {
  return new URL(path, config.origins.shell).href;
}

/** The tools that the home page shows, with the group of each. */
export function listedTools(locale: Locale) {
  return pages.flatMap((page) =>
    page.locale === locale && page.indexable && page.tool && page.variant === undefined
      ? [{ group: page.tool.group, page }]
      : [],
  );
}

/** The path of a legal page, for the links at the bottom of every page. */
export function legalPath(id: LegalId, locale: Locale): string {
  const found = pages.find((page) => page.legal === id && page.locale === locale);
  if (found === undefined) throw new Error(`No page "${id}" in "${locale}"`);
  return found.path;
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

/** The line below the name of a tool on the home page. */
export function summaryOf({ id, locale, tool }: Page): string {
  const summary = toolContent[tool?.id ?? '']?.summary[locale];
  if (summary === undefined) throw new Error(`No summary for page "${id}"`);
  return summary;
}

/** What the search of the home page looks through, in the form it compares. */
export function searchTextOf(page: Page): string {
  const { keywords } = toolContent[page.tool?.id ?? ''] ?? {};
  if (keywords === undefined) throw new Error(`No keywords for page "${page.id}"`);
  return searchable([contentOf(page).h1, summaryOf(page), ...keywords[page.locale]]);
}

/** The other tools of the group. From a page for an exact need, its tool too. */
export function groupPages({ id, tool, locale }: Page): Page[] {
  return listedTools(locale)
    .filter(({ group, page }) => group === tool?.group && page.id !== id)
    .map(({ page }) => page);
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
