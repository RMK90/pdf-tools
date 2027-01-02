import { loadSiteConfig, privacyFacts } from '@pdf-tools/config';
import { sourceRevision } from '@pdf-tools/config/revision';
import {
  createTranslator,
  groupName as groupNameOf,
  guideContent,
  guideWords,
  hasGuides,
  hasLegalPages,
  idPhotoWords,
  isLocale,
  languagesOrCount,
  legalContent,
  legalContentWithAds,
  locales,
  pageFor,
  statedPrivacyFacts,
  statedPrivacyFactsWithAds,
  homeWords,
  toolContent,
  type GuideText,
  type LegalId,
  type LegalText,
  type Locale,
  type PageContent,
} from '@pdf-tools/i18n';
import { sizesFromTheLeft } from '@pdf-tools/ui/photo-size-text.ts';
import { asksForExact, searchable, searchableExact } from './search.ts';
import type { Entry } from './find.ts';
import { privacyDrift } from './privacy.ts';
import {
  buildPages,
  countriesInList,
  groupByTask,
  groupTools,
  guides,
  hasNewHome,
  openIds,
  openVariants,
  optionNames,
  pageIcons,
  publishedGuides,
  publishedTools,
  tools as allTools,
  type Page,
  type ToolDefinition,
  type ToolGroup,
} from '@pdf-tools/tools';

export const config = loadSiteConfig(process.env);
const tools = publishedTools(allTools, config.siteEnv);

export const siteLocales = config.locales.map(toLocale);
export const defaultLocale = toLocale(config.defaultLocale);
export const pages = buildPages(tools, siteLocales, publishedGuides(guides, config.siteEnv));

export const revision = sourceRevision(config);
export const sourceUrl = `${config.source.repository}/tree/${revision}`;

/** What is true of this build. The privacy page carries it, for the checks of a deployment. */
export const facts = privacyFacts(
  config,
  tools.map(({ tier }) => tier),
);
/** The privacy page has a text for each state, and each text says what must be true for it. */
const legalTexts = config.flags.ads ? legalContentWithAds : legalContent;
const stated = config.flags.ads ? statedPrivacyFactsWithAds : statedPrivacyFacts;
const drift = privacyDrift(stated, facts);
if (drift.length > 0) {
  throw new Error(`The privacy page is not true of this build\n${drift.join('\n')}`);
}

/** Absolute, percent-encoded URL on the shell origin. */
export function absoluteUrl(path: string): string {
  return new URL(path, config.origins.shell).href;
}

/** What the home page shows, with the group of each: the tools, and pages with a card of their own. */
export function listedTools(locale: Locale) {
  return pages.flatMap((page) =>
    page.locale === locale &&
    page.indexable &&
    page.tool &&
    (page.variant === undefined || page.variant.hasCard === true)
      ? [{ group: page.tool.group, page }]
      : [],
  );
}

/** Whether this build has the home page with "Open a file", and the groups by task. */
export const isNewHome = hasNewHome(config.siteEnv);

/** The listed tools in their groups, as the home page of this build has them. */
export function groupedTools(locale: Locale) {
  const listed = listedTools(locale);
  return isNewHome ? groupByTask(listed, ({ page }) => page.tool?.id ?? '') : groupTools(listed);
}

export const groupName = (group: ToolGroup, locale: Locale): string =>
  groupNameOf(locale, group, isNewHome);

/** A page about the site. The privacy page and the terms are in English where there is no own one. */
export function legalPage(id: LegalId, locale: Locale): Page {
  const all = pages.filter((page) => page.legal === id);
  const found =
    all.find((page) => page.locale === locale) ?? all.find((one) => one.locale === 'en');
  if (found === undefined) throw new Error(`No page "${id}" for "${locale}"`);
  return found;
}

export function legalTextOf(id: LegalId, locale: Locale): LegalText {
  if (id === 'about') return legalTexts.about[locale];
  if (!hasLegalPages(locale)) throw new Error(`"${id}" is not written in this language`);
  return legalTexts[id][locale];
}

/** The same page in the other languages, or their home pages where it is not written in them. */
export const otherLanguages = (page: Page): { locale: Locale; path: string }[] =>
  siteLocales
    .filter((locale) => locale !== page.locale)
    .map((locale) => ({ locale, path: page.alternates[locale] ?? `/${locale}/` }));

/** The description of the home page, which the site as an app has too. */
export function homeDescription(locale: Locale): string {
  const t = createTranslator(locale);
  const languages = languagesOrCount(locale, siteLocales, (count) =>
    t('home.languageCount', { count }),
  );
  return t('home.description', { languages });
}

/** The frame document of a tool page: on the tool origin, at the same path. */
export function frameUrl({ path }: Page): string {
  return new URL(path, config.origins.tool).href;
}

/** A page without a tool has its own shape, and in common with the others only what stands above. */
const headOnly = ({
  title,
  description,
  h1,
  intro,
}: Pick<PageContent, 'title' | 'description' | 'h1' | 'intro'>): PageContent => ({
  title,
  description,
  h1,
  intro,
  howTo: [],
  faq: [],
  goodToKnow: [],
});

export function guideTextOf({ guide, locale }: Page): GuideText {
  const text = hasGuides(locale) ? guideContent[guide?.id ?? '']?.[locale] : undefined;
  if (text === undefined) throw new Error(`No guide "${guide?.id ?? ''}" in "${locale}"`);
  return text;
}

/** The list of guides, in the languages that have it. */
export const guideListPage = (locale: Locale): Page | undefined =>
  pages.find((page) => page.isGuideList === true && page.locale === locale);

/** All guides of a language, or those that belong to a tool. */
export const guidePages = (locale: Locale, tool?: string): Page[] =>
  pages.filter(
    ({ guide, locale: own }) =>
      guide !== undefined && own === locale && (tool === undefined || guide.tools.includes(tool)),
  );

/** Text of a tool or variant page. The registry check guarantees that it exists. */
export function contentOf(page: Page): PageContent {
  const { id, locale, tool, variant, tablesOf, isGuideList } = page;
  if (page.guide !== undefined) return headOnly(guideTextOf(page));
  if (isGuideList === true && hasGuides(locale)) return headOnly(guideWords[locale]);
  if (tablesOf !== undefined) return withSizes(idPhotoWords[locale].page, locale);
  const content = toolContent[tool?.id ?? ''];
  const main = content?.page[locale];
  const own = variant
    ? content?.variants[variant.id]?.[locale]
    : main && tool && pageFor(main, content.labels[locale], optionNames(tool));
  if (own === undefined) throw new Error(`No content for page "${id}"`);
  if (variant?.idPhoto !== undefined) return withSizes(withCount(own), locale);
  // An answer leads on only to a tool, or a page of one, that this build has.
  const leadsNowhere = (next: { readonly tool: string } | undefined) =>
    next !== undefined && !pages.some((one) => one.id === next.tool);
  if (!own.faq.some(({ next }) => leadsNowhere(next))) return own;
  const faq = own.faq.map(({ question, answer, next }) => ({
    question,
    answer,
    ...(next === undefined || leadsNowhere(next) ? {} : { next }),
  }));
  return { ...own, faq };
}

/**
 * Width and height from left to right, also in Arabic, as the tool and the tables have them. Not in the
 * title and the description, which search engines show, nor in the words that people type.
 */
function withSizes(text: PageContent, locale: Locale): PageContent {
  if (locales[locale].dir === 'ltr') return text;
  const { title, description, keywords, ...shown } = text;
  const ordered = mapTexts(shown, sizesFromTheLeft);
  return { ...ordered, title, description, ...(keywords && { keywords }) };
}

/** The texts say how many countries and regions there are. The number is that of the list. */
const withCount = (text: PageContent): PageContent =>
  mapTexts(text, (line) => line.replaceAll('{countries}', String(countriesInList)));

function mapTexts<T>(value: T, change: (text: string) => string): T {
  if (typeof value === 'string') return change(value) as typeof value;
  if (Array.isArray(value))
    return value.map((one) => mapTexts<unknown>(one, change)) as typeof value;
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([name, one]) => [name, mapTexts<unknown>(one, change)]),
  ) as T;
}

/** The page of tables that belongs to a page of a tool. */
export function tablesPage({ variant, locale }: Page): Page | undefined {
  if (variant?.tables === undefined) return undefined;
  return pages.find((page) => page.tablesOf === variant && page.locale === locale);
}

/** What a tool is called where it stands in a list. A page with a card of its own has its heading. */
export function nameOf(page: Page): string {
  const { id, locale, tool, variant } = page;
  if (isNewHome && variant?.id === 'id-photo') return homeWords[locale].idPhoto;
  if (variant !== undefined) return contentOf(page).h1;
  const name = toolContent[tool?.id ?? '']?.name[locale];
  if (name === undefined) throw new Error(`No name for page "${id}"`);
  return name;
}

/** Whether a page shows an icon of its own, and not that of its tool. The home page of before has none. */
export const hasOwnIcon = ({ variant }: Page): boolean =>
  isNewHome && variant !== undefined && variant.id in pageIcons;

/** The icon that stands for a page in a list. */
export const iconNameOf = (page: Page): string =>
  (hasOwnIcon(page) ? page.variant?.id : toolOf(page)?.id) ?? '';

/** The line below the name of a tool on the home page. */
export function summaryOf(page: Page): string {
  const { id, locale, tool, variant } = page;
  const summary = variant ? contentOf(page).summary : toolContent[tool?.id ?? '']?.summary[locale];
  if (summary === undefined) throw new Error(`No summary for page "${id}"`);
  return summary;
}

/** What the search of the home page looks through, in the form it compares. */
export function searchTextOf(page: Page): string {
  if (page.variant !== undefined) return searchable([summaryOf(page), ownSearchTextOf(page)]);
  const { keywords } = toolContent[page.tool?.id ?? ''] ?? {};
  if (keywords === undefined) throw new Error(`No keywords for page "${page.id}"`);
  return searchable([nameOf(page), contentOf(page).h1, summaryOf(page), ...keywords[page.locale]]);
}

/** The words of a page for an exact need that find it alone, as those of a tool find the tool. */
export function ownSearchTextOf(page: Page): string {
  const { h1, title, keywords } = contentOf(page);
  return keywords === undefined ? '' : searchable([h1, title, ...keywords]);
}

/** The words that find a page for an exact need: its own in every language, and those of its tool. */
export function exactSearchTextOf(page: Page): string {
  const { id, tool, variant, locale } = page;
  const { keywords, page: main } = toolContent[tool?.id ?? ''] ?? {};
  if (keywords === undefined || main === undefined) throw new Error(`No keywords for "${id}"`);
  // Words of its own say all of it, and those of its tool would find it for other sizes.
  const { keywords: words, h1, title } = contentOf(page);
  if (words !== undefined) return searchableExact([h1, title, ...words]);
  const own = pages
    .filter((other) => other.tool === tool && other.variant === variant)
    .flatMap((other) => [contentOf(other).h1, contentOf(other).title]);
  // Other sizes and formats among the words of the tool would find this page for them.
  const shared = [main[locale].h1, ...keywords[locale]].filter(
    (text) => !asksForExact(text) && !UNIT.test(text),
  );
  return searchableExact([...own, ...shared]);
}
const UNIT = /\b[km][bo]\b|byte|octet|كيلو|ميجا/i;

/** The pages for an exact need of a language, with the tool of each. */
export const exactPages = (locale: Locale): Page[] =>
  pages.filter((page) => page.locale === locale && page.indexable && page.variant !== undefined);

/** The tool and its pages for exact needs, without the page itself. Empty for most tools. */
export function familyPages({ id, tool, locale }: Page): Page[] {
  if (tool?.variants === undefined) return [];
  return pages.filter((page) => page.tool === tool && page.locale === locale && page.id !== id);
}

/** What stands above the pages for exact needs. */
export function familyHeading(
  { id, variantsAre, variants = [] }: ToolDefinition,
  locale: Locale,
): string {
  const t = createTranslator(locale);
  if (variantsAre === 'formats') return t('tool.formats');
  if (variantsAre !== 'scans') return t('tool.sizes');
  const content = toolContent[id];
  const heading = [
    content?.labels[locale].scans,
    ...variants.map((variant) => content?.variants[variant.id]?.[locale]?.scans),
  ]
    .map((says) => says?.['pages'])
    .find((says) => says !== undefined);
  if (typeof heading !== 'string') throw new Error(`No heading for the pages of "${id}"`);
  return heading;
}

/** Where a page for an exact need leads when it is not enough. */
export function nextPage(page: Page, variant: string | undefined): Page {
  const next = [
    ...familyPages(page),
    ...pages.filter(({ tablesOf, locale }) => tablesOf && locale === page.locale),
  ].find((other) => (other.variant ?? other.tablesOf?.tables)?.id === variant);
  if (next === undefined) throw new Error(`"${page.id}" leads to no page "${variant ?? ''}"`);
  return next;
}

/** The other tools of the group. */
export function groupPages({ tool, locale }: Page): Page[] {
  return groupedTools(locale)
    .filter(({ group }) => group === tool?.group)
    .flatMap(({ tools: own }) => own.map(({ page }) => page))
    .filter((page) => page.tool !== tool);
}

/** A page by its id: that of a tool, or one beside it. */
export function toolPage(id: string, locale: Locale): Page {
  const found = pages.find((page) => page.id === id && page.locale === locale);
  if (found === undefined) throw new Error(`No page for the tool "${id}"`);
  return found;
}

/** The pages of the tools that a result or the chosen file can go on to, by the id of the tool. */
export function onwardPages({ tool, variant, locale }: Page): Record<string, string> {
  return Object.fromEntries(
    [...(variant?.next ?? tool?.next ?? []), ...(tool?.before ?? [])].map((id) => [
      id,
      encodeURI(toolPage(id, locale).path),
    ]),
  );
}

/** The pages that can follow the card "Open a file", by the id that the frame says. */
export function openPages(locale: Locale): Record<string, string> {
  return Object.fromEntries(
    openIds.flatMap((id) => {
      const own = openVariants[id];
      const wanted = own === undefined ? id : `${own.tool}/${own.variant}`;
      const page = pages.find((one) => one.id === wanted && one.locale === locale);
      return page === undefined ? [] : [[id, encodeURI(page.path)]];
    }),
  );
}

/** Where people may want to go next. */
export function relatedPages({ tool, locale }: Page): Page[] {
  return [...(tool?.related ?? []), ...(tool?.relatedTables ?? [])].map((id) =>
    toolPage(id, locale),
  );
}

/** The group whose colours a page has: that of its tool, or of the tool that its tables serve. */
export const groupOf = (page: Page): ToolGroup | undefined => toolOf(page)?.group;

/** The tool of a page, or the one that its tables serve. */
export function toolOf({ tool, tablesOf }: Page): ToolDefinition | undefined {
  return (
    tool ?? tools.find(({ variants = [] }) => tablesOf !== undefined && variants.includes(tablesOf))
  );
}

function toLocale(value: string): Locale {
  if (!isLocale(value)) throw new Error(`Locale "${value}" has no catalogue in packages/i18n`);
  return value;
}

/** What the search of the new home page looks through: every tool and every page for an exact need. */
export function searchEntries(locale: Locale): (Entry & { readonly page: Page })[] {
  const listed = listedTools(locale).map(({ page }) => page);
  const exact = exactPages(locale).filter((page) => !listed.includes(page));
  return [...listed, ...exact].map((page) => ({
    page,
    tool: page.tool?.id ?? '',
    variant: page.variant?.id,
    name: nameOf(page),
    words: page.variant === undefined ? searchTextOf(page) : exactSearchTextOf(page),
    ownWords: page.variant === undefined ? undefined : ownSearchTextOf(page) || undefined,
  }));
}
