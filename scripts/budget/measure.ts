import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

export interface PageBudget {
  /** Path of the HTML file inside the build, with forward slashes. */
  page: string;
  /** Gzipped size of all JavaScript the page loads up front. */
  bytes: number;
}

/** Measures every page of a build. Dynamic imports are not counted: they load on demand. */
export function measurePages(dist: string): PageBudget[] {
  const pages = globSync('**/*.html', { cwd: dist }).sort();
  if (pages.length === 0) throw new Error(`Found no pages in ${dist}. Run "pnpm build" first.`);

  return pages.map((page) => {
    const file = path.join(dist, page);
    const { inline, urls } = findScripts(readFileSync(file, 'utf8'));
    const files = new Set<string>();
    for (const url of urls) collect(dist, resolveUrl(dist, file, url), files);

    const sources = [...inline, ...[...files].map((script) => readFileSync(script))];
    const bytes = sources.reduce((sum, source) => sum + gzipSync(source).length, 0);
    return { page: page.replaceAll('\\', '/'), bytes };
  });
}

function findScripts(html: string): { inline: string[]; urls: string[] } {
  const inline: string[] = [];
  const urls: string[] = [];

  for (const [, attributes = '', body = ''] of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
  )) {
    const src = attribute(attributes, 'src');
    const type = attribute(attributes, 'type') ?? '';
    if (src !== undefined) urls.push(src);
    else if (/^(?:|module|text\/javascript)$/i.test(type)) inline.push(body);
  }
  for (const [, attributes = ''] of html.matchAll(/<link\b([^>]*)>/gi)) {
    const href = attribute(attributes, 'href');
    if (attribute(attributes, 'rel') === 'modulepreload' && href !== undefined) urls.push(href);
  }
  for (const [, attributes = ''] of html.matchAll(/<astro-island\b([^>]*)>/gi)) {
    for (const name of ['component-url', 'renderer-url']) {
      const url = attribute(attributes, name);
      if (url !== undefined) urls.push(url);
    }
  }
  return { inline, urls };
}

function attribute(attributes: string, name: string): string | undefined {
  const match = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(["']?)(.*?)(?:\\1(?=\\s|/|$)|$)`, 'is').exec(
    attributes,
  );
  return match?.[2];
}

/** Adds a script and everything it imports statically. */
function collect(dist: string, file: string, files: Set<string>): void {
  if (files.has(file)) return;
  files.add(file);
  const source = readFileSync(file, 'utf8');
  for (const [, url = ''] of source.matchAll(/\b(?:import|from)\s*["']([^"']+)["']/g)) {
    collect(dist, resolveUrl(dist, file, url), files);
  }
}

function resolveUrl(dist: string, from: string, url: string): string {
  if (/^(?:[a-z]+:)?\/\//i.test(url)) throw new Error(`Script from another origin: ${url}`);
  const pathname = decodeURI(url.replace(/[?#].*$/, ''));
  return pathname.startsWith('/')
    ? path.join(dist, pathname)
    : path.join(path.dirname(from), pathname);
}
