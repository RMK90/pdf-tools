import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { needsOf, type Place } from '../ci/needs.ts';

/** The build of these pages holds documents of fixtures/ (playwright.config.ts, "golden"). */
const onGoldenPages: readonly string[] = ['golden.spec.ts', 'recognise.spec.ts'];

type Specs = 'all' | readonly string[];

/** The file behind "@pdf-tools/golden/cases". */
function inPackage(name: string): string {
  const [, folder = '', inside = ''] = /^@pdf-tools\/([^/]+)(?:\/(.+))?$/.exec(name) ?? [];
  const { exports } = JSON.parse(readFileSync(`packages/${folder}/package.json`, 'utf8')) as {
    exports: string | Readonly<Record<string, string>>;
  };
  const file = typeof exports === 'string' ? exports : exports[inside ? `./${inside}` : '.'];
  if (file === undefined) throw new Error(`${name} is not in packages/${folder}/package.json`);
  return path.posix.join('packages', folder, file);
}

const imported = new Map<string, readonly string[]>();
/** The files of this repository that a file imports. What is no script imports nothing. */
export function importsOf(file: string): readonly string[] {
  const known = imported.get(file);
  if (known !== undefined) return known;
  const names = /\.tsx?$/.test(file)
    ? [
        ...readFileSync(file, 'utf8').matchAll(
          /(?:from|import)\s*\(?\s*['"`]((?:\.|@pdf-tools\/)[^'"`]+)['"`]/g,
        ),
      ]
        // "tokens.css?raw" is that file, taken as text.
        .map(([, name = '']) => name.replace(/\?.*$/, ''))
        .map((name) =>
          name.startsWith('.') ? path.posix.join(path.posix.dirname(file), name) : inPackage(name),
        )
    : [];
  const files = names.filter((name) => existsSync(name));
  imported.set(file, files);
  return files;
}

/** A file and every file it imports, also through others. */
export function reachOf(start: string): ReadonlySet<string> {
  const found = new Set([start]);
  // A set also goes through what is added meanwhile.
  for (const file of found) for (const other of importsOf(file)) found.add(other);
  return found;
}

export const specFiles = (): string[] =>
  readdirSync('e2e').filter((name) => name.endsWith('.spec.ts'));

/** The browser tests that changed files call for, by the names of their files, or all of them. */
export function chooseSpecs(files: readonly string[], place: Place): Specs {
  const chosen = new Set<string>();
  const reached = specFiles().map((spec) => [spec, reachOf(`e2e/${spec}`)] as const);
  for (const file of files) {
    const needs = needsOf(file, place);
    if (needs === 'all') return 'all';
    if (needs === 'nothing' || needs === 'unit') continue;
    const names =
      needs === 'importers'
        ? reached.filter(([, all]) => all.has(file)).map(([spec]) => spec)
        : needs;
    for (const name of names) chosen.add(name);
    if (file.startsWith('fixtures/') && onGoldenPages.some((name) => names.includes(name)))
      for (const name of onGoldenPages) chosen.add(name);
  }
  return [...chosen].sort();
}
