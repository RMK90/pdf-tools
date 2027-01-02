import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  isHiddenFromSearch,
  placeholderTexts,
  privacyFacts,
  strictTransport,
  type SiteConfig,
} from '@pdf-tools/config';
import {
  catalogues,
  guideContent,
  hasLegalPages,
  homeWords,
  isLocale,
  toolContent,
} from '@pdf-tools/i18n';
import {
  findsScannedTables,
  guides,
  hasNewHome,
  iconOf,
  optionNames,
  pageIcons,
  publishedGuides,
  publishedTools,
  tools,
  type ToolDefinition,
} from '@pdf-tools/tools';
import { parseHeadersFile } from '../static-server/headers.ts';

/** Text files of a build, by path relative to its folder, with "/" between folders. */
export type BuiltFiles = ReadonlyMap<string, string>;
export type Site = 'shell' | 'tool';

/** An origin of this computer, with or without a scheme. */
const LOCAL_ORIGIN =
  /(?:https?:)?\/\/(?:localhost|[\w-]+\.localhost|127(?:\.\d{1,3}){3}|\[::1\]|0\.0\.0\.0)(?::\d+)?/gi;

/** Lists what is wrong with a build that is about to be published. Empty if nothing is. */
export function checkBuild(
  site: Site,
  files: BuiltFiles,
  config: SiteConfig,
  all = tools,
): string[] {
  const problems: string[] = [];
  const required = [
    '_headers',
    ...(site === 'shell'
      ? [
          '_redirects',
          '404.html',
          'favicon.svg',
          ...config.locales.flatMap((locale) => [
            `${locale}/404.html`,
            `${locale}/manifest.webmanifest`,
          ]),
        ]
      : []),
    'THIRD_PARTY_NOTICES.txt',
    ...(site === 'shell' || isHiddenFromSearch(config) ? ['robots.txt'] : []),
  ];
  for (const name of required) if (!files.has(name)) problems.push(`${name} is missing`);
  const published = new Set(publishedTools(all, config.siteEnv).map(({ id }) => id));
  const early = [
    ...all.filter(({ id }) => !published.has(id)),
    // Pages of a tool can wait too. On staging none is early.
    ...(config.siteEnv === 'production'
      ? all.flatMap(({ variants = [] }) =>
          variants
            .filter((one) => one.stagingOnly === true)
            .flatMap((one) => (one.tables === undefined ? [one] : [one, one.tables])),
        )
      : []),
  ].flatMap(({ slugs }) => Object.values(slugs));
  for (const name of files.keys())
    if (name.split('/').some((part) => early.includes(part)))
      problems.push(`${name} belongs to a tool that is not published yet`);

  const held = all.filter(({ id }) => !published.has(id));
  problems.push(...partsProblems(files, config));
  problems.push(...iconProblems(files, held, config), ...textProblems(files, held, published));
  problems.push(
    ...scanProblems(files, publishedTools(all, config.siteEnv)),
    ...waitingProblems(files, publishedTools(all, config.siteEnv)),
    ...scanTableProblems(files, publishedTools(all, config.siteEnv)),
    ...homeProblems(files, published, config),
    ...guideProblems(files, config),
  );

  const headers = files.get('_headers') ?? '';
  const { shell, tool } = config.origins;
  const embedding =
    site === 'shell'
      ? {
          rule: `frame-src ${tool} blob:`,
          problem: `_headers does not let the shell embed ${tool}`,
        }
      : {
          rule: `frame-ancestors ${shell}`,
          problem: `_headers does not let ${shell} embed the tool`,
        };
  if (files.has('_headers') && !headers.includes(embedding.rule)) problems.push(embedding.problem);

  if (isHiddenFromSearch(config)) {
    if (files.has('_headers') && !headers.includes('X-Robots-Tag: noindex, nofollow')) {
      problems.push('_headers does not keep search engines away');
    }
    if (files.has('robots.txt') && !/^Disallow: \/$/m.test(files.get('robots.txt') ?? '')) {
      problems.push('robots.txt does not keep search engines away');
    }
    if (files.has('sitemap.xml')) problems.push('sitemap.xml must not exist in staging');
  } else {
    problems.push(...productionProblems(site, files, config));
  }
  if (site === 'shell') problems.push(...privacyProblems(files, config));

  for (const [name, text] of files) {
    for (const origin of new Set(text.match(LOCAL_ORIGIN)))
      problems.push(`${name} names ${origin}`);
  }
  return problems;
}

/** Nothing on the public site shows that a tool is coming, not even its icon. */
function iconProblems(
  files: BuiltFiles,
  held: readonly ToolDefinition[],
  { siteEnv }: SiteConfig,
): string[] {
  if (siteEnv !== 'production') return [];
  // The home page of before shows the icon of the tool for its pages too.
  const waiting = hasNewHome(siteEnv) ? [] : Object.keys(pageIcons);
  const early = [...held.map(({ id }) => id), ...waiting];
  return [...files].flatMap(([name, text]) => [
    ...early
      // Between quotes of any kind, since a path can begin like another one.
      .filter((id) => ['"', "'", '`'].some((quote) => text.includes(iconOf(id).path + quote)))
      .map((id) => `${name} has the icon of "${id}", which is not published yet`),
    ...(name.split('/').includes('tool-icons')
      ? [`${name} shows all icons, for staging alone`]
      : []),
  ]);
}

/** What only the page of the parts has: a class of its own, in its script and in its looks. */
const PARTS_PAGE = 'shop-ground';

/** The page that shows every part in every state is for us, and so is all that it loads (docs/design/parts.md). */
function partsProblems(files: BuiltFiles, { siteEnv }: SiteConfig): string[] {
  if (siteEnv !== 'production') return [];
  return [...files]
    .filter(([name, text]) => name.split('/').includes('parts') || text.includes(PARTS_PAGE))
    .map(([name]) => `${name} shows the parts, for staging alone`);
}

/** Shorter texts, such as "Pages", are said by other tools too. */
const OWN_LENGTH = 25;

/** Every text in a part of the content. */
const textsIn = (part: unknown): string[] =>
  typeof part === 'string'
    ? [part]
    : typeof part === 'object' && part !== null
      ? Object.values(part).flatMap(textsIn)
      : [];

/**
 * Takes the sentences out of a file that the public site says anyway, in its tools and its messages. What waits can
 * say the same, alone or as a part of such a sentence, and only outside of it is it a sign.
 */
function withoutPublic(waiting: readonly string[], published: ReadonlySet<string>) {
  const around = [
    ...Object.entries(toolContent)
      .filter(([id]) => published.has(id))
      .map(([, content]) => content),
    catalogues,
  ]
    .flatMap(textsIn)
    .filter((sentence) => waiting.some((text) => sentence.includes(text)));
  return (content: string) =>
    around.reduce((left, sentence) => left.replaceAll(sentence, ''), content);
}

/** What a tool says that is not published yet: on its card, on its page and in the tool itself. */
function textProblems(
  files: BuiltFiles,
  held: readonly ToolDefinition[],
  published: ReadonlySet<string>,
): string[] {
  const texts = held.map(({ id }) => {
    const content = toolContent[id];
    if (content === undefined) return { id, own: [] };
    const all = [
      ...Object.values(content.summary),
      ...Object.values(content.page).flatMap(({ description, intro }) => [description, intro]),
      ...Object.values(content.labels).flatMap(({ says = {} }) => Object.values(says)),
    ];
    const own = all.filter((text): text is string => typeof text === 'string');
    return { id, own: own.filter(({ length }) => length >= OWN_LENGTH) };
  });
  const rest = withoutPublic(
    texts.flatMap(({ own }) => own),
    published,
  );
  return [...files].flatMap(([name, content]) => {
    const left = rest(content);
    return texts
      .filter(({ own }) => own.some((text) => left.includes(text)))
      .map(({ id }) => `${name} has the texts of "${id}", which is not published yet`);
  });
}

/** Without a tool that reads scans, a build has neither the reader nor a word about it. */
function scanProblems(files: BuiltFiles, published: readonly ToolDefinition[]): string[] {
  const canRead = published.some(({ run }) => run.recognises === true);
  const says = Object.entries(toolContent).flatMap(([id, { labels }]) => {
    const { variants = [] } = published.find((tool) => tool.id === id) ?? {};
    if (variants.some(({ readsScans }) => readsScans === true)) return [];
    // The way to the tool that reads them.
    const lead = canRead ? [] : ['readFirst'];
    return Object.values(labels).flatMap(({ scans }) =>
      ['choice', 'choiceHint', 'willRead', 'tickFirst', ...lead].flatMap((name) => {
        const sentence = scans?.[name];
        return typeof sentence === 'string' ? [sentence] : [];
      }),
    );
  });
  return [...files].flatMap(([name, text]) => {
    const hasReader = !canRead && name.endsWith('.js') && text.includes('.traineddata');
    return hasReader || says.some((sentence) => text.includes(sentence))
      ? [`${name} reads scans, which is not published yet`]
      : [];
  });
}

/**
 * What only the finder of tables in scans has: a sign that text recognition makes of a drawn line. And the words
 * by which the same page knows another language.
 */
const FINDER_CODE = /¦|\\xA6|\\u00A6|zwischen wenn nur noch mehr/i;

/** Without the page for scans of the tool for Excel files, no build looks for tables in scans. */
function scanTableProblems(files: BuiltFiles, published: readonly ToolDefinition[]): string[] {
  if (findsScannedTables(published)) return [];
  const says = Object.values(toolContent['pdf-to-excel']?.variants ?? {})
    .flatMap((page) => Object.values(page))
    .flatMap(({ description, intro, scans = {} }) => [description, intro, ...Object.values(scans)])
    .filter((text) => typeof text === 'string')
    .filter(({ length }) => length >= OWN_LENGTH);
  return [...files].flatMap(([name, text]) =>
    (name.endsWith('.js') && FINDER_CODE.test(text)) ||
    says.some((sentence) => text.includes(sentence))
      ? [`${name} finds tables in scans, which is not published yet`]
      : [],
  );
}

/** What a guide says stays on staging with it. */
function guideProblems(files: BuiltFiles, { siteEnv }: SiteConfig): string[] {
  const shown = publishedGuides(guides, siteEnv);
  return guides
    .filter((guide) => !shown.includes(guide))
    .flatMap(({ id }) => {
      const says = Object.values(guideContent[id] ?? {}).flatMap(
        ({ description, intro, fromTool }) => [description, intro, fromTool],
      );
      return [...files]
        .filter(([, text]) => says.some((sentence) => text.includes(sentence)))
        .map(([name]) => `${name} has the guide "${id}", which is not published yet`);
    });
}

/** The public site says nothing of the home page with "Open a file" as long as it waits. */
function homeProblems(
  files: BuiltFiles,
  published: ReadonlySet<string>,
  { siteEnv }: SiteConfig,
): string[] {
  if (hasNewHome(siteEnv)) return [];
  const says = textsIn(homeWords).filter(({ length }) => length >= OWN_LENGTH);
  const rest = withoutPublic(says, published);
  return [...files]
    .map(([name, text]) => [name, rest(text)] as const)
    .filter(([, text]) => says.some((sentence) => text.includes(sentence)))
    .map(([name]) => `${name} has the texts of the new home page, which is not published yet`);
}

/** What only the writer of Word files with the layout has: the height of a row. */
const LAYOUT_CODE = 'w:trHeight';

/** An option that waits on staging is not on the public site, and nor is a word about it, or its code. */
function waitingProblems(files: BuiltFiles, published: readonly ToolDefinition[]): string[] {
  const wordOptions = published.find(({ id }) => id === 'pdf-to-word');
  const keepsLayout = wordOptions !== undefined && optionNames(wordOptions).includes('result');
  const says = Object.entries(toolContent).flatMap(([id, { labels }]) => {
    const tool = published.find((one) => one.id === id);
    if (tool === undefined) return [];
    return Object.values(labels).flatMap(({ more }) => {
      if (more === undefined || optionNames(tool).includes(more.option)) return [];
      const { page, options } = more;
      const hints = Object.values(options).flatMap((one) => Object.values(one.hints ?? {}));
      return [...hints, page.description, page.intro, page.faq?.[0]?.answer].filter(
        (text) => text !== undefined,
      );
    });
  });
  return [...files].flatMap(([name, text]) => {
    const hasCode = !keepsLayout && name.endsWith('.js') && text.includes(LAYOUT_CODE);
    return hasCode || says.some((sentence) => text.includes(sentence))
      ? [`${name} has an option that is not published yet`]
      : [];
  });
}

function productionProblems(site: Site, files: BuiltFiles, config: SiteConfig): string[] {
  const problems: string[] = [];
  const headers = files.get('_headers') ?? '';
  for (const [name, value] of Object.entries(strictTransport(config))) {
    if (!headers.includes(`${name}: ${value}`)) {
      problems.push(`_headers does not send ${name}: ${value}`);
    }
  }
  // The notices alone may stay out of search. Everything else has to be found.
  const hides = parseHeadersFile(headers).some(
    ({ path, headers: sent }) =>
      sent['x-robots-tag'] !== undefined && path !== '/THIRD_PARTY_NOTICES.txt',
  );
  if (hides) {
    problems.push('_headers hides the site from search engines');
  }
  if (/^Disallow: \/$/m.test(files.get('robots.txt') ?? '')) {
    problems.push('robots.txt hides the site from search engines');
  }
  if (site === 'shell' && !files.has('sitemap.xml')) problems.push('sitemap.xml is missing');
  for (const [name, text] of files) {
    for (const placeholder of placeholderTexts) {
      if (text.includes(placeholder)) problems.push(`${name} shows the placeholder ${placeholder}`);
    }
  }
  return problems;
}

/** The privacy page carries the facts that it was built for. They must be those of this config. */
function privacyProblems(files: BuiltFiles, config: SiteConfig): string[] {
  const expected = JSON.stringify(
    privacyFacts(
      config,
      tools.map(({ tier }) => tier),
    ),
  );
  const stated = [...files].flatMap(([name, text]) => {
    const facts = /data-privacy-facts="([^"]*)"/.exec(text)?.[1];
    return facts === undefined ? [] : [{ name, facts: facts.replace(/&#34;|&quot;/g, '"') }];
  });
  const written = config.locales.filter((locale) => isLocale(locale) && hasLegalPages(locale));
  if (stated.length !== written.length) {
    return [
      `${String(stated.length)} privacy pages, expected one for each of ${String(written.length)} languages`,
    ];
  }
  return stated
    .filter(({ facts }) => facts !== expected)
    .map(({ name }) => `${name} states other facts than the config`);
}

const TEXT = new Set(['.html', '.js', '.css', '.txt', '.json', '.xml', '.svg', '.webmanifest', '']);

/** Reads the text files of a build folder. Binary files cannot hold an origin of the config. */
export function readBuild(folder: string): Map<string, string> {
  const files = new Map<string, string>();
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !TEXT.has(path.extname(entry.name))) continue;
    const file = path.join(entry.parentPath, entry.name);
    files.set(path.relative(folder, file).replaceAll('\\', '/'), readFileSync(file, 'utf8'));
  }
  return files;
}
