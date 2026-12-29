import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { findComponentViolations, parseComponents } from '../notices/components.ts';
import { expectedPackages, type Platforms } from './coverage.ts';
import { findViolations, parsePolicy, type PnpmLicences } from './evaluate.ts';

const policy = parsePolicy(
  JSON.parse(readFileSync(new URL('policy.json', import.meta.url), 'utf8')),
);

// "-r" matters: without it pnpm leaves out most packages used only by workspace projects.
const report = JSON.parse(
  execSync('pnpm -r licenses list --json', { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }),
) as PnpmLicences;

// CI sets this variable so that pnpm installs the optional packages of every platform.
const requested = process.env.PNPM_CONFIG_SUPPORTED_ARCHITECTURES;
const platforms: Platforms =
  requested === undefined
    ? { os: [process.platform], cpu: [process.arch], libc: ['glibc'] }
    : (JSON.parse(requested) as Platforms);

const reported = new Set(
  Object.values(report).flatMap((packages) =>
    packages.flatMap(({ name, versions }) => versions.map((version) => `${name}@${version}`)),
  ),
);
const lockfile = readFileSync(new URL('../../pnpm-lock.yaml', import.meta.url), 'utf8');
const unchecked = expectedPackages(lockfile, platforms).filter((id) => !reported.has(id));
if (unchecked.length > 0) {
  throw new Error(`Not installed, so not checked. Run "pnpm install".\n${unchecked.join('\n')}`);
}
const total = reported.size;

const components = parseComponents(
  readFileSync(new URL('../../docs/THIRD_PARTY.md', import.meta.url), 'utf8'),
);
const violations = [
  ...findViolations(report, policy),
  ...findComponentViolations(components, policy).map(({ binary, name, licence }) => ({
    name,
    version: `in the ${binary} binary`,
    licence,
  })),
];
for (const { name, version, licence } of violations) {
  console.error(`${name}@${version}: ${licence}`);
}

if (violations.length > 0) {
  console.error(`\n${String(violations.length)} of ${String(total)} packages break the policy.`);
  console.error('See docs/THIRD_PARTY.md and scripts/licences/policy.json.');
  process.exitCode = 1;
} else {
  console.log(
    `All ${String(total)} packages for ${platforms.os.join(', ')} on ${platforms.cpu.join(', ')} meet the licence policy, and so do ${String(components.length)} compiled-in components.`,
  );
}
