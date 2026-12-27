import { execFileSync } from 'node:child_process';
import { fail, run } from '../deploy/steps.ts';
import { chooseSpecs } from './choose.ts';

/**
 * The checks before a push, see docs/TESTING.md: the unit tests, and in Chromium the browser tests that
 * the change calls for. Those marked @cross always run with them. GitHub runs the other browsers.
 *
 *   pnpm test:changed          since the branch left "main", with what is not committed yet
 *   pnpm test:changed --list   only says what would run
 */
const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean);
const base = execFileSync('git', ['merge-base', 'origin/main', 'HEAD'], { encoding: 'utf8' });
const files = [
  ...git('diff', '--name-only', '--no-renames', '-z', base.trim()),
  ...git('ls-files', '--others', '--exclude-standard', '-z'),
];
const specs = chooseSpecs(files);
console.log(`${String(files.length)} changed files`);
console.log(
  specs === 'all'
    ? 'Browser tests: all, in Chromium'
    : specs.length === 0
      ? 'Browser tests: none'
      : `Browser tests: ${specs.join(', ')}, and those marked @cross`,
);

if (!process.argv.includes('--list')) {
  const needsBrowser = specs === 'all' || specs.length > 0;
  const commands = ['pnpm test', ...(needsBrowser ? ['pnpm build'] : [])];
  const results = await Promise.all(commands.map((command) => run(command, process.env, true)));
  for (const [at, { code, output }] of results.entries()) {
    if (code !== 0) fail(`${commands[at] ?? ''} failed:\n${output}`);
    console.log(`ok  ${commands[at] ?? ''}`);
  }
  if (needsBrowser) {
    const { code } = await run(
      specs === 'all'
        ? 'pnpm exec playwright test --project=chromium'
        : 'pnpm exec playwright test --config playwright.changed.config.ts',
      { ...process.env, E2E_SPECS: specs === 'all' ? '' : specs.join(',') },
    );
    process.exitCode = code;
  }
}
