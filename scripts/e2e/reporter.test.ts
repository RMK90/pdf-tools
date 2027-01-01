import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { browserCounts } from '../git/push-check.ts';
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
  const own = {
    ...process.env,
    CI: undefined,
    GITHUB_ACTIONS: undefined,
    GITHUB_OUTPUT: undefined,
    GITHUB_STEP_SUMMARY: undefined,
  };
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
const commit = () => {
  git('add', '--all');
  const name = ['-c', 'user.name=Test', '-c', 'user.email=test@users.noreply.github.com'];
  const { status, stderr } = git(...name, 'commit', '--quiet', '--allow-empty', '-m', 'test');
  if (status !== 0) throw new Error(String(stderr));
};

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
  const GITHUB_OUTPUT = path.join(folder, 'answers.txt');
  const { status, stats, output } = run({ GITHUB_ACTIONS: 'true', GITHUB_OUTPUT });
  expect({ status, ...stats }).toMatchObject({ status: 0, expected: 5, flaky: 1, unexpected: 0 });
  // So that the recordings of this green run are kept.
  expect(readFileSync(GITHUB_OUTPUT, 'utf8')).toBe('unsteady=true\n');
  // After all others. Which of the two workers starts first is open.
  const order = readFileSync(path.join(folder, 'order.txt'), 'utf8').trim().split('\n');
  expect(order.at(-1)).toBe('first 1');
  expect(order.slice(0, -1).sort()).toEqual(['first 0', 'other', 'other', 'other', 'other']);
  expect(output).toContain(`::warning title=${UNSTEADY_TITLE}::one | merge.spec.ts › fails once`);
  expect(readFileSync(path.join(folder, '.git/unsteady-tests.txt'), 'utf8')).toMatch(
    /^\d{4}-\d\d-\d\d one \| merge\.spec\.ts › fails once\n$/,
  );
});

test('what no run leaves out does not pass by a second try, and the run is red', () => {
  const once = `if (test.info().retry === 0) throw new Error('no');`;
  const file = (...tests: string[]) =>
    [`import { test } from '@playwright/test';`, ...tests].join('\n');
  const proof = `test.info().annotations.push({ type: 'sends nothing' });`;
  const names = ['merge.spec.ts › a proof', 'merge.spec.ts › around it › a header @policy'];
  write(
    'e2e/merge.spec.ts',
    file(
      // The mark comes while the test runs, here only at the second try.
      `test('a proof', () => { ${once} ${proof} });`,
      `test.describe('around it', () => { test('a header @policy', () => { ${once} }); });`,
      `test('another', () => { ${once} });`,
    ),
  );
  const { status, stats, output } = run({ GITHUB_ACTIONS: 'true' });
  expect({ status, ...stats }).toMatchObject({ status: 1, flaky: 3, unexpected: 0 });
  expect(output).toContain(
    `::error title=Failed once::${names.map((one) => `one | ${one}`).join('%0A')}`,
  );
  // They are named for the list as well, since they need a cause like the others.
  expect(output).toMatch(
    new RegExp(`::warning title=${UNSTEADY_TITLE}::.*a proof.*@policy.*another`),
  );
  // The check before a push reads the counts, and finds the same.
  const report = readFileSync(path.join(folder, 'result.json'), 'utf8');
  expect(browserCounts(report)).toEqual({ passed: 2, failed: 2, skipped: 0, unsteady: 1 });
  write('e2e/merge.spec.ts', file(`test('another', () => { ${once} });`));
  expect(run().status).toBe(0);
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

describe('the memory of passes', () => {
  let count = 0;
  const memory = () => ({ E2E_PASSES: path.join(folder, `.git/passes-${String(++count)}.json`) });
  beforeAll(() => {
    git('init', '--quiet');
    write('.gitignore', 'node_modules\n*.txt\nresult.json\ntest-results\n');
    write('e2e/merge.spec.ts', quiet('merge one', 'merge two'));
    write('e2e/split.spec.ts', quiet('split one'));
    write('e2e/golden.spec.ts', quiet('golden'));
    write(
      'e2e/quiet.spec.ts',
      `import { test } from '@playwright/test';
      test('a proof', () => { test.info().annotations.push({ type: 'sends nothing' }); });`,
    );
    commit();
  });
  const always = ['a proof', 'golden'];
  const all = [...always, 'merge one', 'merge two', 'split one'];

  test('what has passed is left out until a file changes that it depends on', () => {
    const env = memory();
    expect(run(env).titles).toEqual(all);
    expect(run(env)).toMatchObject({ status: 0, titles: always });
    // Without the memory, as in the weekly run.
    expect(run().titles).toEqual(all);

    mkdirSync(path.join(folder, 'docs'), { recursive: true });
    write('docs/TESTING.md', 'A document');
    commit();
    expect(run(env).titles).toEqual(always);

    write('e2e/split.spec.ts', quiet('split one', 'split two'));
    commit();
    expect(run(env).titles).toEqual([...always, 'split one', 'split two']);

    write('package.json', '{ "type": "module", "private": true }');
    commit();
    expect(run(env).titles).toEqual([...all, 'split two']);

    write('e2e/split.spec.ts', quiet('split one'));
    commit();
  });

  test('changes that are in no commit are tested whole, and nothing is kept', () => {
    const env = memory();
    write('e2e/new.spec.ts', quiet('new'));
    expect(run(env).titles).toEqual([...always, 'merge one', 'merge two', 'new', 'split one']);
    expect(existsSync(env.E2E_PASSES)).toBe(false);
    rmSync(path.join(folder, 'e2e/new.spec.ts'));
  });

  test('a file with settings that git does not know ends the memory', () => {
    const env = memory();
    run(env);
    write('.git/info/exclude', '.env\n');
    write('.env', 'FEATURE_ADS=true');
    expect(run(env).titles).toEqual(all);
    rmSync(path.join(folder, '.env'));
    expect(run(env).titles).toEqual(always);
  });

  test('a memory that cannot be read is empty', () => {
    const env = memory();
    writeFileSync(env.E2E_PASSES, '{"version":1,"passes":');
    expect(run(env).titles).toEqual(all);
  });

  test('only a pass at the first try is kept: no failure, no skipped test, no unsteady one', () => {
    write(
      'e2e/merge.spec.ts',
      `import { test } from '@playwright/test';
      test('fails', () => { throw new Error('no'); });
      test('fails as it should', () => { test.fail(); throw new Error('no'); });
      test('is skipped', () => { test.skip(); });
      test('is unsteady', () => { if (test.info().retry === 0) throw new Error('no'); });
      test('passes', () => {});`,
    );
    commit();
    const env = memory();
    run(env);
    expect(run(env).titles).toEqual(
      [...always, 'fails', 'fails as it should', 'is skipped', 'is unsteady'].sort(),
    );
    write('e2e/merge.spec.ts', quiet('merge one', 'merge two'));
    commit();
  });

  test('every test is in one part, also when the parts remember different things', () => {
    const [first, second] = [memory(), memory()];
    const one = run(first, '--shard=1/2').titles;
    const two = run(second, '--shard=2/2').titles;
    expect([...one, ...two].sort()).toEqual(all);
    // The first remembers, the second has lost its memory.
    run(first, '--shard=1/2');
    expect(run(memory(), '--shard=2/2').titles).toEqual(two);
  });
});
