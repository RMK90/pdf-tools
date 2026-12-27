import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { unread } from '../ci/text-only.ts';

/** Tests of the site around the tools, and of how a tool sits in its page. */
export const siteSpecs: readonly string[] = [
  'accessibility',
  'ads',
  'ads-on',
  'crawl',
  'diagnostics',
  'files',
  'first-window',
  'install',
  'isolation',
  'legal',
  'merge',
  'new-language',
  'next-tool',
  'notices',
  'one-scrollbar',
  'pages',
  'recovery',
  'shell',
  'shell-policy',
  'tool-origin',
  'verification',
  'workspace',
  'your-tools',
].map((name) => `${name}.spec.ts`);

type Specs = 'all' | readonly string[];

/**
 * What a change to a place needs, by the first pattern that fits. "importers" are the tests that import
 * the file, also through others. A place that is not listed needs everything, as does every package.
 */
const rules: readonly (readonly [RegExp, Specs | 'importers'])[] = [
  ...unread.map((pattern) => [pattern, []] as const),
  [/^(docs\/THIRD_PARTY\.md|docs\/notices\/|scripts\/notices\/)/, ['notices.spec.ts']],
  [/^(e2e|fixtures)\//, 'importers'],
  [/^apps\/web\//, siteSpecs],
  // These have unit tests, or run by themselves. scripts/static-server serves all tests, so not here.
  [/^(live|\.github|scripts\/(bench|budget|ci|competitor|corpus|deploy))\//, 'importers'],
  [/^scripts\/(design|e2e|git|i18n|licences|lint|sizes)\//, 'importers'],
];

const importsOf = (file: string) =>
  [...readFileSync(file, 'utf8').matchAll(/(?:from|import) '(\.[^']+)'/g)].map(([, name = '']) =>
    path.posix.join(path.posix.dirname(file), name),
  );

/** Each test with every file it imports, also through others. */
function reach(): ReadonlyMap<string, ReadonlySet<string>> {
  const specs = readdirSync('e2e').filter((name) => name.endsWith('.spec.ts'));
  return new Map(
    specs.map((spec) => {
      const found = new Set([`e2e/${spec}`]);
      // A set also goes through what is added meanwhile.
      for (const file of found) {
        if (file.endsWith('.ts')) for (const other of importsOf(file)) found.add(other);
      }
      return [spec, found];
    }),
  );
}

/** The browser tests that changed files call for, by the names of their files, or all of them. */
export function chooseSpecs(files: readonly string[]): Specs {
  const reached = reach();
  const chosen = new Set<string>();
  for (const file of files) {
    const [, needs] = rules.find(([pattern]) => pattern.test(file)) ?? [undefined, 'all' as const];
    if (needs === 'all') return 'all';
    const names =
      needs === 'importers'
        ? [...reached].filter(([, all]) => all.has(file)).map(([spec]) => spec)
        : needs;
    for (const name of names) chosen.add(name);
  }
  return [...chosen].sort();
}
