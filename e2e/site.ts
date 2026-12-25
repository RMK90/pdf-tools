import { loadSiteConfig } from '@pdf-tools/config';
import { isLocale } from '@pdf-tools/i18n';
import { buildPages, publishedTools, tools as allTools } from '@pdf-tools/tools';

export const config = loadSiteConfig(process.env);
const tools = publishedTools(allTools, config.siteEnv);

/** Every page the build must contain. New registry entries are tested without new test code. */
export const pages = buildPages(tools, config.locales.filter(isLocale));

/** One home page and one tool page per locale, for checks of the shared layout. */
export const samplePages = pages.filter(
  (page) => !page.variant && (!page.tool || page.tool === tools[0]),
);

export const absolute = (path: string) => new URL(path, config.origins.shell).href;
