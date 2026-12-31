import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { FAILED_TESTS } from './failed-tests.ts';
import { UNSTEADY_TITLE } from './unsteady-list.ts';

/** Playwright itself, on a few tests that open no browser, with the reporter and the settings of the real ones. */
const folder = mkdtempSync(path.join(tmpdir(), 'reporter-'));
const root = path.join(import.meta.dirname, '../..');
afterAll(() => {
  rmSync(folder, { recursive: true });
});
const write = (name: string, text: string) => {
  writeFileSync(path.join(folder, name), text);
};

beforeAll(() => {
  symlinkSync(path.join(root, 'node_modules'), path.join(folder, 'node_modules'), 'junction');
  mkdirSync(path.join(folder, 'e2e'));
  write('package.json', '{ "type": "module" }');
  write(
    'playwright.config.ts',
    `export default {
      testDir: 'e2e', fullyParallel: true, workers: 2, ...${JSON.stringify(FAILED_TESTS)},
      projects: [{ name: 'one' }],
      reporter: [['json', { outputFile: 'result.json' }], [${JSON.stringify(path.join(root, 'scripts/e2e/reporter.ts'))}]],
    };`,
  );
});

interface Suite {
  readonly specs?: readonly { readonly title: string; readonly ok: boolean }[];
  readonly suites?: readonly Suite[];
}
const titlesOf = ({ specs = [], suites = [] }: Suite): string[] => [
  ...specs.map(({ title }) => title),
  ...suites.flatMap(titlesOf),
];

function run(env: Readonly<Record<string, string>> = {}, ...args: string[]) {
  // Also on GitHub, these runs are not those of GitHub.
  const own = { ...process.env, CI: undefined, GITHUB_ACTIONS: undefined };
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [path.join(root, 'node_modules/@playwright/test/cli.js'), 'test', ...args],
    { cwd: folder, env: { ...own, ...env }, encoding: 'utf8' },
  );
  const { stats, suites } = JSON.parse(readFileSync(path.join(folder, 'result.json'), 'utf8')) as {
    stats: Readonly<Record<'expected' | 'unexpected' | 'flaky' | 'skipped', number>>;
    suites: readonly Suite[];
  };
  return { status, output: stdout + stderr, stats, titles: suites.flatMap(titlesOf).sort() };
}
/** A test file of tests that do nothing. */
const quiet = (...titles: string[]) =>
  [
    `import { test } from '@playwright/test';`,
    ...titles.map((title) => `test('${title}', () => {});`),
  ].join('\n');

test('a file that is asked for runs whole, and of the others what is marked @cross', () => {
  write('e2e/merge.spec.ts', quiet('a hint', 'the whole way @cross'));
  write('e2e/split.spec.ts', quiet('another hint', 'the other way @cross'));
  expect(run().titles).toHaveLength(4);
  expect(run({ E2E_SPECS: 'all' }).titles).toHaveLength(4);
  expect(run({ E2E_SPECS: 'none' }).titles).toEqual([
    'the other way @cross',
    'the whole way @cross',
  ]);
  const { status, titles } = run({ E2E_SPECS: 'merge.spec.ts' });
  expect(status).toBe(0);
  expect(titles).toEqual(['a hint', 'the other way @cross', 'the whole way @cross']);
});

/** A folder of git of its own, so that nothing is written into the real one. */
const git = (...args: string[]) => spawnSync('git', args, { cwd: folder });

test('a failed test runs again once, alone, and passes as unsteady, which is written down', () => {
  git('init', '--quiet');
  write(
    'e2e/merge.spec.ts',
    `import { appendFileSync } from 'node:fs';
    import { test } from '@playwright/test';
    const say = (text) => appendFileSync('order.txt', text + '\\n');
    test('fails once', () => { say('first ' + test.info().retry); if (test.info().retry === 0) throw new Error('no'); });
    for (const n of [1, 2, 3, 4]) test('steady ' + n, async () => { await new Promise((done) => setTimeout(done, 100)); say('other'); });`,
  );
  write('e2e/split.spec.ts', quiet('steady too'));
  const { status, stats, output } = run({ GITHUB_ACTIONS: 'true' });
  expect({ status, ...stats }).toMatchObject({ status: 0, expected: 5, flaky: 1, unexpected: 0 });
  // After all others.
  expect(readFileSync(path.join(folder, 'order.txt'), 'utf8').trim().split('\n')).toEqual([
    'first 0',
    ...['other', 'other', 'other', 'other'],
    'first 1',
  ]);
  expect(output).toContain(`::warning title=${UNSTEADY_TITLE}::one | merge.spec.ts › fails once`);
  expect(readFileSync(path.join(folder, '.git/unsteady-tests.txt'), 'utf8')).toMatch(
    /^\d{4}-\d\d-\d\d one \| merge\.spec\.ts › fails once\n$/,
  );
});

test('a test that fails twice is a fault, and many faults do not run again one by one', () => {
  write(
    'e2e/merge.spec.ts',
    `import { appendFileSync } from 'node:fs';
    import { test } from '@playwright/test';
    for (let n = 0; n < 25; n++) test('broken ' + n, () => {
      appendFileSync('tries.txt', String(test.info().retry));
      throw new Error('no');
    });`,
  );
  const { status, stats } = run();
  // Each of them has run once, and is counted.
  expect({ status, ...stats }).toMatchObject({ status: 1, flaky: 0, unexpected: 25 });
  const tries = readFileSync(path.join(folder, 'tries.txt'), 'utf8');
  expect(tries).toBe('0'.repeat(25) + '1'.repeat(10));
});
