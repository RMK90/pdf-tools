import { parseAllDocuments } from 'yaml';

export interface Platforms {
  os: readonly string[];
  cpu: readonly string[];
  libc: readonly string[];
}

type Dependencies = Readonly<Record<string, string>>;

interface Lockfile {
  importers: Record<string, Record<string, Record<string, { version: string }>>>;
  packages: Record<string, Partial<Record<keyof Platforms, readonly string[]>>>;
  snapshots: Record<string, { dependencies?: Dependencies; optionalDependencies?: Dependencies }>;
}

/**
 * Lists "name@version" for each package that pnpm installs on any of the platforms.
 * With "production", development dependencies of the workspace projects are left out.
 * Walks the dependency graph, so packages needed only by a skipped package are left out.
 */
export function expectedPackages(
  lockfile: string,
  platforms: Platforms,
  { production = false } = {},
): string[] {
  // A leading document holds pnpm's own version. The project is always the last one.
  const { importers, packages, snapshots } = parseAllDocuments(lockfile).at(-1)?.toJS() as Lockfile;

  const queue = Object.values(importers)
    .flatMap((groups) => Object.entries(groups))
    .filter(([group]) => !production || group !== 'devDependencies')
    .map(([, group]) => group)
    .flatMap((group) => Object.entries(group).map(([name, { version }]) => key(name, version)));
  const visited = new Set<string>();
  const found = new Set<string>();

  for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
    if (visited.has(id) || id.includes('@link:')) continue;
    visited.add(id);

    const snapshot = snapshots[id];
    const packageId = id.replace(/\(.*$/, '');
    const locked = packages[packageId];
    if (snapshot === undefined || locked === undefined) throw new Error(`"${id}" is not locked`);
    const installs = (['os', 'cpu', 'libc'] as const).every((field) =>
      supports(locked[field], platforms[field]),
    );
    if (!installs) continue;

    found.add(packageId.replace('@runtime:', '@'));
    const needs = { ...snapshot.dependencies, ...snapshot.optionalDependencies };
    queue.push(...Object.entries(needs).map(([name, version]) => key(name, version)));
  }
  return [...found].sort();
}

/** An aliased dependency already carries its real name: "name@version". */
function key(name: string, version: string): string {
  return /^@?[^@(]+@/.test(version) ? version : `${name}@${version}`;
}

function supports(rules: readonly string[] | undefined, values: readonly string[]): boolean {
  if (rules === undefined) return true;
  const allowed = rules.filter((rule) => !rule.startsWith('!'));
  return values.some(
    (value) => !rules.includes(`!${value}`) && (allowed.length === 0 || allowed.includes(value)),
  );
}
