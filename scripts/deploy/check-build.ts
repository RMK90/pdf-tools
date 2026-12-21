import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { isHiddenFromSearch, type SiteConfig } from '@pdf-tools/config';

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
  config: Pick<SiteConfig, 'origins' | 'siteEnv'>,
): string[] {
  const problems: string[] = [];
  const required = [
    '_headers',
    ...(site === 'shell' ? ['_redirects'] : []),
    'THIRD_PARTY_NOTICES.txt',
    ...(site === 'shell' || isHiddenFromSearch(config) ? ['robots.txt'] : []),
  ];
  for (const name of required) if (!files.has(name)) problems.push(`${name} is missing`);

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
  }

  for (const [name, text] of files) {
    for (const origin of new Set(text.match(LOCAL_ORIGIN)))
      problems.push(`${name} names ${origin}`);
  }
  return problems;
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
