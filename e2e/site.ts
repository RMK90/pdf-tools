import { loadSiteConfig } from '@pdf-tools/config';
import { groupName, isLocale, type Locale } from '@pdf-tools/i18n';
import {
  buildPages,
  groupByTask,
  guides,
  hasNewHome,
  publishedGuides,
  publishedTools,
  groupTools,
  tools as allTools,
  type ToolGroup,
} from '@pdf-tools/tools';

export const config = loadSiteConfig(process.env);
const tools = publishedTools(allTools, config.siteEnv);

/** Every language of the build. Each of its pages is opened once, and its layout is checked. */
export const siteLocales = config.locales.filter(isLocale);
/**
 * The languages in which every tool is tested in full: one for each direction. The code is the same in
 * the others, so they have the tests of "new-language.spec.ts" (docs/TESTING.md, "A language more").
 */
export const toolLocales = siteLocales.filter((locale) => locale === 'en' || locale === 'ar');
/** The languages that have those tests of their own instead. */
export const otherLocales = siteLocales.filter((locale) => locale !== 'en' && locale !== 'ar');

/** Every page the build must contain. New registry entries are tested without new test code. */
export const pages = buildPages(tools, siteLocales, publishedGuides(guides, config.siteEnv));

/** The home page with "Open a file" and its groups by task. Without it, the one of the public site. */
export const isNewHome = hasNewHome(config.siteEnv);

/** The tools that the home page lists, by group. */
export const listedGroups = (locale: string) => {
  const listed = pages.flatMap((page) =>
    page.locale === locale && page.indexable && page.tool && (!page.variant || page.variant.hasCard)
      ? [{ group: page.tool.group, page }]
      : [],
  );
  return isNewHome ? groupByTask(listed, ({ page }) => page.tool?.id ?? '') : groupTools(listed);
};
export const nameOfGroup = (locale: Locale, group: ToolGroup) =>
  groupName(locale, group, isNewHome);

/** One home page and one tool page per locale, for checks of the shared layout. */
export const samplePages = pages.filter(
  (page) => !page.variant && (!page.tool || page.tool === tools[0]),
);

export const absolute = (path: string) => new URL(path, config.origins.shell).href;

/** A page about the site, in English where the language has none of its own. */
export const legalPath = (id: string, locale: Locale): string => {
  const all = pages.filter((page) => page.id === id);
  const found =
    all.find((page) => page.locale === locale) ?? all.find((one) => one.locale === 'en');
  return encodeURI(found?.path ?? 'missing');
};
