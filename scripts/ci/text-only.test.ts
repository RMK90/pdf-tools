import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { isTextOnly, unread } from './text-only.ts';

describe('a change that no build and no test can notice', () => {
  test.each([
    ['a session report', ['docs/sessions/S20-report.md', 'PROJECT_STATE.md', 'DECISIONS.md']],
    ['the other project documents', ['ROADMAP.md', 'SPECS.md', 'docs/LAUNCH.md']],
    ['a new study', ['docs/spikes/S99-something.md']],
    ['the list of changed texts', ['docs/texts-s43.md']],
  ])('%s', (_name, files) => {
    expect(isTextOnly(files)).toBe(true);
  });

  test.each([
    ['code', ['packages/tools/src/stamps.ts']],
    ['code beside a report', ['docs/sessions/S20-report.md', 'e2e/stamps.spec.ts']],
    ['the register that the notices are made from', ['docs/THIRD_PARTY.md']],
    ['a licence text', ['docs/notices/mupdf/zlib.txt']],
    ['the count that a guide is checked against', ['docs/tools/inspect.md']],
    ['the workflow', ['.github/workflows/ci.yml']],
    ['markdown in a place that nobody has confirmed', ['apps/web/src/pages/new.md', 'docs/NEW.md']],
    ['a name that only begins like an allowed one', ['PROJECT_STATE.md.ts', 'docs/spikes/run.ts']],
    ['nothing, which says that the list is wrong', []],
  ])('not: %s', (_name, files) => {
    expect(isTextOnly(files)).toBe(false);
  });
});

test('no code reads a file whose changes skip the tests', () => {
  const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n');
  const code = tracked.filter((file) => /\.(ts|tsx|astro|js|mjs|css|sh|yml)$/.test(file));
  const reads = /(?:read|URL|import|glob|source|open|cat)\w*\W[^\n]*?['"`]([^'"`\n]+\.md)['"`]/gi;
  const found = code.flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(reads)].map(
      ([, name = '']) => [file, name.replace(/^(\.{1,2}\/)+/, '')] as const,
    ),
  );
  // It does find what is read.
  expect(found.map(([, name]) => name)).toContain('docs/THIRD_PARTY.md');
  expect(found.filter(([, name]) => unread.some((pattern) => pattern.test(name)))).toEqual([]);
});

/** Windows has another "bash" in its path, which is not a shell of this computer. */
const bash = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : '/bin/bash';

describe.runIf(existsSync(bash))('the required check "e2e" of the workflow', () => {
  const workflow = readFileSync('.github/workflows/ci.yml', 'utf8');
  const [, line = 'exit 9'] = /\n {2}e2e:\n[^]*?- run: (test "\$RESULT.+)\n/.exec(workflow) ?? [];

  test.each([
    ['the browsers passed', 'success', 'success', 'false', true],
    ['the browsers passed, and the files are not known', 'success', 'failure', '', true],
    ['skipped on purpose', 'skipped', 'success', 'true', true],
    ['a browser failed', 'failure', 'success', 'false', false],
    ['a browser failed, whatever else is said', 'failure', 'success', 'true', false],
    ['a browser was cancelled', 'cancelled', 'success', 'false', false],
    ['skipped, although the change is not only text', 'skipped', 'success', 'false', false],
    ['skipped, and the files are not known', 'skipped', 'failure', '', false],
  ])('%s', (_name, RESULT, CHANGES, TEXT_ONLY, passes) => {
    const { status } = spawnSync(bash, ['-e', '-c', line], {
      env: { ...process.env, RESULT, CHANGES, TEXT_ONLY },
    });
    expect(status).toBe(passes ? 0 : 1);
  });
});
