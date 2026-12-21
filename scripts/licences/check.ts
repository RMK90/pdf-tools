import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { findViolations, parsePolicy, type PnpmLicences } from './evaluate.ts';

const policy = parsePolicy(
  JSON.parse(readFileSync(new URL('policy.json', import.meta.url), 'utf8')),
);

// "-r" matters: without it pnpm leaves out most packages used only by workspace projects.
const report = JSON.parse(
  execSync('pnpm -r licenses list --json', { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }),
) as PnpmLicences;

const total = Object.values(report)
  .flat()
  .reduce((sum, item) => sum + item.versions.length, 0);
if (total === 0) throw new Error('pnpm reported no packages. Run "pnpm install" first.');

const violations = findViolations(report, policy);
for (const { name, version, licence } of violations) {
  console.error(`${name}@${version}: ${licence}`);
}

if (violations.length > 0) {
  console.error(`\n${String(violations.length)} of ${String(total)} packages break the policy.`);
  console.error('See docs/THIRD_PARTY.md and scripts/licences/policy.json.');
  process.exitCode = 1;
} else {
  console.log(`All ${String(total)} installed packages meet the licence policy.`);
}
