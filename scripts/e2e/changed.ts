import { execFileSync } from 'node:child_process';
import { fail, run } from '../deploy/steps.ts';
import { cleanTree, forgetResult, keepResult, passesHere, reports } from '../git/push-state.ts';
import { chooseSpecs } from './choose.ts';
import { chosenAs } from './chosen.ts';

/**
 * The checks before a push, see docs/TESTING.md: lint, types and translations, the unit tests, and in Chromium the
 * browser tests that the change calls for. Those marked @cross always run with them. GitHub runs the other browsers.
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
const specs = chooseSpecs(files, 'here');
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
  const tree = cleanTree();
  const { unit, browser } = reports();
  forgetResult();
  /** Side by side. Nothing goes on, and nothing is pushed, when one of them fails. */
  const all = async (commands: readonly string[]) => {
    const results = await Promise.all(commands.map((command) => run(command, process.env, true)));
    for (const [at, { code, output }] of results.entries()) {
      if (code !== 0) fail(`${commands[at] ?? ''} failed:\n${output}`);
      console.log(`ok  ${commands[at] ?? ''}`);
    }
  };
  // First, since they take a minute. In S45 two whole runs on GitHub were red with one of these as well.
  await all(['pnpm i18n:check', 'pnpm typecheck', 'pnpm lint']);
  const units = `pnpm exec vitest run --reporter=default --reporter=json --outputFile.json="${unit}"`;
  await all([units, ...(needsBrowser ? ['pnpm build'] : [])]);
  if (needsBrowser) {
    // A pass counts for the files that were built, and only for these.
    const isSame = tree !== undefined && cleanTree() === tree;
    await run('pnpm exec playwright test --project=chromium --add-reporter=json', {
      ...process.env,
      E2E_SPECS: chosenAs(specs),
      E2E_PASSES: isSame ? passesHere() : '',
      PLAYWRIGHT_JSON_OUTPUT_FILE: browser,
    });
  }
  // The counts that the test runners wrote decide, and no exit code.
  const counts = keepResult(tree, needsBrowser);
  for (const [name, one] of Object.entries({ Unit: counts.unit, Browser: counts.browser }))
    if (one !== undefined)
      console.log(
        `${name} tests: ${String(one.passed)} passed, ${String(one.failed)} failed, ${String(one.skipped ?? 0)} skipped, ${String(one.unsteady ?? 0)} unsteady`,
      );
  if (counts.unit.failed + (counts.browser?.failed ?? 0) > 0) fail('The check found failures.');
}
