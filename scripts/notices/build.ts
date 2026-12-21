import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expectedPackages } from '../licences/coverage.ts';
import { parseComponents, parseCreditLines } from './components.ts';
import { renderNotices } from './render.ts';

/**
 * Writes THIRD_PARTY_NOTICES, which both sites publish.
 *
 * Packages are those in the lockfile that a workspace project needs for more than development.
 * That includes the site generator, because parts of it can end up in pages. Packages tied to one
 * platform are native build tools and are left out, which also gives the same file everywhere.
 */
const repo = fileURLToPath(new URL('../..', import.meta.url));
const read = (file: string) => readFileSync(path.join(repo, file), 'utf8');

const register = read('docs/THIRD_PARTY.md');
const shipped = new Set(
  expectedPackages(read('pnpm-lock.yaml'), { os: [], cpu: [], libc: [] }, { production: true }),
);

type Listed = Record<string, { name: string; versions: string[]; paths: string[] }[]>;
const listed = JSON.parse(
  execSync('pnpm -r licenses list --json', { cwd: repo, encoding: 'utf8', maxBuffer: 1e8 }),
) as Listed;

const packages = Object.entries(listed)
  .flatMap(([licence, items]) =>
    items.flatMap(({ name, versions, paths }) =>
      versions.map((version, index) => ({ name, version, licence, folder: paths[index] ?? '' })),
    ),
  )
  .filter(({ name, version }) => shipped.delete(`${name}@${version}`))
  .map((item) => ({ ...item, texts: licenceTexts(item.folder) }));
if (shipped.size > 0) {
  throw new Error(`Not installed. Run "pnpm install".\n${[...shipped].join('\n')}`);
}

const components = parseComponents(register).map((component) => ({
  ...component,
  texts: component.notices.map(read),
}));

const notices = renderNotices({ creditLines: parseCreditLines(register), components, packages });
writeFileSync(path.join(repo, 'THIRD_PARTY_NOTICES'), notices);

const silent = packages.filter(({ texts }) => texts.length === 0).length;
console.log(
  `THIRD_PARTY_NOTICES: ${String(components.length)} components, ${String(packages.length)} packages ` +
    `(${String(silent)} without a licence file), ${String(Math.round(notices.length / 1000))} KB.`,
);

function licenceTexts(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^(licen[cs]e|copying|notice)/i.test(entry.name))
    .map((entry) => readFileSync(path.join(folder, entry.name), 'utf8'));
}
