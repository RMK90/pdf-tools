import { createHash } from 'node:crypto';
import { existsSync, globSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { release } from 'node:os';
import path from 'node:path';
import { loadSiteConfig } from '@pdf-tools/config';
import { needsOf } from '../ci/needs.ts';
import { git } from '../git/git.ts';
import { reachOf } from './choose.ts';

/**
 * What a browser test was tested with, as one word. While that word is the same, a pass counts, and the test
 * does not run again (docs/TESTING.md, "What has passed is not run again").
 *
 * The word is made from the sources and not from the built site: the same sources, packages and settings
 * give the same site, except for the commit in it, which no test judges beyond comparing it with git. So it holds for
 * all builds that the tests open, and is known before any of them is made.
 */
const digest = (value: unknown): string =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** The content of every file of a commit, as git names it. */
export type Contents = ReadonlyMap<string, string>;

export const contentsOf = (commit: string): Contents =>
  new Map(
    git('ls-tree', '-r', '-z', commit)
      .split('\0')
      .filter(Boolean)
      .map((line) => {
        // "100644 blob 1234	docs/TESTING.md"
        const [about = '', file = ''] = line.split('\t');
        return [file, about] as const;
      }),
  );

/**
 * Whether every test depends on a file. Not what no browser test and no build reads, and not what a test has
 * to import, which "ofSpec" adds for that test. The documents in fixtures/ are also in the page with the golden files, and
 * some are read by their address, so they count for all.
 */
function isForAll(file: string): boolean {
  if (file.startsWith('fixtures/') && !file.endsWith('.test.ts')) return true;
  const needs = needsOf(file, 'github');
  return needs !== 'nothing' && needs !== 'unit' && needs !== 'importers';
}

/**
 * All of these, and what they import, also from folders that need no browser by themselves. The settings of
 * Playwright are among them, and so is this memory: after a change of either it begins again.
 */
function forAll(contents: Contents): readonly unknown[] {
  const files = new Set<string>();
  for (const file of contents.keys())
    if (isForAll(file)) for (const one of reachOf(file)) files.add(one);
  return listed(files, contents);
}

/** What a test file and everything it imports hold. */
const ofSpec = (spec: string, contents: Contents): readonly unknown[] =>
  listed(reachOf(`e2e/${spec}`), contents);

function listed(files: Iterable<string>, contents: Contents): readonly unknown[] {
  return [...files].sort().map((file) => {
    const content = contents.get(file);
    if (content === undefined) throw new Error(`${file} is in no commit`);
    return [file, content];
  });
}

/** Everything around the sources. Each entry can change what a browser does, or what is built. */
function surroundings(env: NodeJS.ProcessEnv): readonly unknown[] {
  // Written by pnpm. With another one than in the commit, other packages are installed.
  const packages = readFileSync('node_modules/.pnpm/lock.yaml', 'utf8');
  // Read by the builds and ignored by git, so no commit says what they hold.
  if (globSync('{,apps/*/}.env*').some((name) => !name.endsWith('.example')))
    throw new Error('A file .env can change the builds');
  const settings = Object.entries(env)
    .filter(([name]) =>
      /^(E2E_PORTS|CI|TZ|LANG|LC_.*|NODE_.*|TOOL_BUILD|RECOGNISE_ORIGIN|PLAYWRIGHT_.*|PUBLIC_.*|VITE_.*|ASTRO_.*)$/.test(
        name,
      ),
    )
    // Says where a report goes.
    .filter(([name]) => !name.startsWith('PLAYWRIGHT_JSON'))
    .sort(([a], [b]) => a.localeCompare(b));
  return [
    [process.platform, process.arch, release(), process.version],
    // The computers of GitHub: the version of the system with its fonts and packages.
    [env.ImageOS, env.ImageVersion],
    settings,
    loadSiteConfig(env),
    digest(packages),
  ];
}

export interface Tested {
  readonly file: string;
  readonly title: string;
  /** Tests ask for its name. */
  readonly project: string;
  /** What the project sets: the browser, its window, its colours. */
  readonly settings: unknown;
}

/** Gives the word for each test. Throws where something is not known. Then no pass may count, and none be kept. */
export function keysFor(contents: Contents, env: NodeJS.ProcessEnv): (test: Tested) => string {
  const all = digest(forAll(contents));
  const around = surroundings(env);
  const specs = new Map<string, string>();
  return ({ file, title, project, settings }) => {
    const spec = specs.get(file) ?? digest(ofSpec(file, contents));
    specs.set(file, spec);
    return digest([all, around, spec, file, title, project, settings]);
  };
}

const VERSION = 1;
const DAY = 24 * 60 * 60 * 1000;
/** Browsers and systems change under a test in ways that nobody lists. The weekly run is the other half of this. */
const COUNTS_FOR = 7;

interface Kept {
  readonly version: number;
  /** The word for a test, and the day on which it passed. */
  readonly passes: Readonly<Record<string, string>>;
}

/** What cannot be read, or has another form, says nothing. */
export function readPasses(file: string, now = Date.now()): ReadonlyMap<string, string> {
  if (!existsSync(file)) return new Map();
  try {
    const { version, passes } = JSON.parse(readFileSync(file, 'utf8')) as Partial<Kept>;
    if (version !== VERSION || typeof passes !== 'object') return new Map();
    return new Map(
      Object.entries(passes).filter(([key, day]) => {
        const age = now - Date.parse(day);
        return /^[0-9a-f]{64}$/.test(key) && age > -DAY && age < COUNTS_FOR * DAY;
      }),
    );
  } catch {
    return new Map();
  }
}

/** Added to what is there. Written beside it first, so that a run that is stopped leaves no half of a file. */
export function keepPasses(file: string, keys: readonly string[], now = Date.now()): void {
  const day = new Date(now).toISOString().slice(0, 10);
  const passes = Object.fromEntries([
    ...readPasses(file, now),
    ...keys.map((key) => [key, day] as const),
  ]);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(`${file}.new`, JSON.stringify({ version: VERSION, passes } satisfies Kept));
  renameSync(`${file}.new`, file);
}

/** The tree of the commit, if the folder holds that and nothing else. */
export const treeHere = (): string | undefined =>
  git('status', '--porcelain') === '' ? git('rev-parse', 'HEAD^{tree}') : undefined;
