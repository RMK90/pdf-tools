import type { Page } from '@pdf-tools/tools';
import type { BuiltFiles } from './check-build.ts';

/** What every public page has, so that people find it (CLAUDE.md, "A new public page"). */
const LONGEST_TITLE = 60;
const LONGEST_DESCRIPTION = 155;
const FEWEST_LINKS_IN = 2;

interface Site {
  readonly origin: string;
  readonly defaultLocale: string;
  readonly siteName: string;
  /** Staging has none. */
  readonly hasSitemap: boolean;
}

const plain = (text: string) =>
  text
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();

/** The attributes of every such tag. */
function tags(html: string, name: string): Readonly<Record<string, string>>[] {
  return [...html.matchAll(new RegExp(`<${name}\\s([^>]*)>`, 'g'))].map(([, inside = '']) =>
    Object.fromEntries(
      [...inside.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key = '', value = '']) => [
        key,
        plain(value),
      ]),
    ),
  );
}

/** Lists what the pages of the shell lack. Whether a text answers its search, only people can say. */
export function checkPages(files: BuiltFiles, pages: readonly Page[], site: Site): string[] {
  const absolute = (path: string) => new URL(path, site.origin).href;
  const fileOf = ({ path }: Page) => `${path.slice(1)}index.html`;
  const indexed = pages.filter(({ indexable }) => indexable);
  /** The addresses that a page leads to, without the part after "#". */
  const linksOf = new Map(
    pages.map((page) => [
      page,
      new Set(
        tags(files.get(fileOf(page)) ?? '', 'a').flatMap(({ href }) => {
          const url = URL.parse(href ?? '', absolute(page.path));
          return url === null ? [] : [url.origin + url.pathname];
        }),
      ),
    ]),
  );
  const sitemap = files.get('sitemap.xml') ?? '';
  const tools = new Set(
    pages.filter(({ tool }) => tool !== undefined).map(({ path }) => absolute(path)),
  );

  return indexed.flatMap((page) => {
    const name = fileOf(page);
    const html = files.get(name);
    if (html === undefined) return [`${name} is missing`];
    const url = absolute(page.path);
    const metas = tags(html, 'meta');
    const meta = (key: string) =>
      metas.find((one) => one.name === key || one.property === key)?.content ?? '';
    const links = tags(html, 'link');
    const problems: string[] = [];

    const title = plain(/<title>([^<]*)</.exec(html)?.[1] ?? '').replace(` | ${site.siteName}`, '');
    if (title === '' || title.length > LONGEST_TITLE)
      problems.push(`has a title of ${String(title.length)} characters`);
    const { length } = meta('description');
    if (length === 0 || length > LONGEST_DESCRIPTION)
      problems.push(`has a description of ${String(length)} characters`);

    const headings = html.match(/<h1[\s>]/g)?.length ?? 0;
    if (headings !== 1) problems.push(`has ${String(headings)} h1, expected 1`);
    const after = html.slice(html.search(/<h1[\s>]/));
    if (plain(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/.exec(after)?.[1] ?? '') === '')
      problems.push('has no first paragraph');

    if (links.find(({ rel }) => rel === 'canonical')?.href !== url)
      problems.push('does not name itself as canonical');
    const fallback = (page.alternates as Record<string, string>)[site.defaultLocale];
    const languages = Object.entries({
      ...page.alternates,
      ...(fallback !== undefined && { 'x-default': fallback }),
    }).map(([lang, path]) => `${lang} ${absolute(path)}`);
    const named = links.flatMap(({ hreflang, href }) =>
      hreflang === undefined ? [] : [`${hreflang} ${href ?? ''}`],
    );
    if (languages.sort().join() !== named.sort().join())
      problems.push('does not name every language it has as hreflang');

    for (const key of ['og:title', 'og:description', 'og:url', 'og:image'])
      if (meta(key) === '' || (key === 'og:url' && meta(key) !== url))
        problems.push(`has no ${key} of its own`);
    if (!hasData(html, page, url)) problems.push('lacks the structured data of its kind');
    if (meta('robots').includes('noindex')) problems.push('says noindex');
    if (site.hasSitemap && !sitemap.includes(`<loc>${url}</loc>`))
      problems.push('is not in the sitemap');

    const from = pages.filter(
      (other) =>
        other !== page && other.locale === page.locale && linksOf.get(other)?.has(url) === true,
    ).length;
    if (from < FEWEST_LINKS_IN)
      problems.push(
        `has links from ${String(from)} page${from === 1 ? '' : 's'}, expected ${String(FEWEST_LINKS_IN)}`,
      );
    const leads = [...(linksOf.get(page) ?? [])].some((to) => to !== url && tools.has(to));
    // Those about the site speak of all tools, and lead to the list of them. So does the list of guides.
    if (page.legal === undefined && page.isGuideList !== true && !leads)
      problems.push('has no link to a tool');
    return problems.map((problem) => `${name} ${problem}`);
  });
}

function hasData(html: string, { tool, guide, id }: Page, url: string): boolean {
  const text = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1];
  if (text === undefined) return false;
  const { '@graph': graph } = JSON.parse(text) as {
    '@graph': { '@type': string; url?: string }[];
  };
  const other = guide === undefined ? 'WebPage' : 'Article';
  const kind = tool !== undefined || id === 'home' ? 'WebApplication' : other;
  return graph[0]?.['@type'] === kind && graph[0].url === url;
}
