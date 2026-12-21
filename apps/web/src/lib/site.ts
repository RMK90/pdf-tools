import { execFileSync } from 'node:child_process';
import { loadSiteConfig } from '@pdf-tools/config';
import { isLocale, toolContent, type Locale, type PageContent } from '@pdf-tools/i18n';
import { buildPages, tools, type Page } from '@pdf-tools/tools';

export const config = loadSiteConfig(process.env);

export const siteLocales = config.locales.map(toLocale);
export const defaultLocale = toLocale(config.defaultLocale);
export const pages = buildPages(tools, siteLocales);

/** The commit this build was made from. Set SOURCE_REVISION when building outside a Git clone. */
export const revision =
  config.source.revision ?? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
export const sourceUrl = `${config.source.repository}/tree/${revision}`;

/** Absolute, percent-encoded URL on the shell origin. */
export function absoluteUrl(path: string): string {
  return new URL(path, config.origins.shell).href;
}

/** Text of a tool or variant page. The registry check guarantees that it exists. */
export function contentOf({ id, locale, tool, variant }: Page): PageContent {
  const content = toolContent[tool?.id ?? ''];
  const text = variant ? content?.variants[variant.id] : content?.page;
  if (text === undefined) throw new Error(`No content for page "${id}"`);
  return text[locale];
}

function toLocale(value: string): Locale {
  if (!isLocale(value)) throw new Error(`Locale "${value}" has no catalogue in packages/i18n`);
  return value;
}
