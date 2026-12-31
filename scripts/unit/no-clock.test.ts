import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import { HANGS, NEVER_COMES } from './limits.ts';

const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '*.test.ts'], {
  encoding: 'utf8',
})
  .split('\n')
  .filter((file) => file !== '' && !file.endsWith('no-clock.test.ts'));

/** Three sessions lost runs to tests that were hundredths of a second over while the computer was busy. */
test.each([
  ['asks the clock how long something took', /performance\.now\(|Date\.now\(/],
  ['has a limit of its own', /testTimeout|hookTimeout|\{ timeout: [\d_]+ \}|^\s*\}, [\d_]{4,}\);/m],
])('no unit test %s', (_name, sign) => {
  expect(files.length).toBeGreaterThan(100);
  expect(files.filter((file) => sign.test(readFileSync(file, 'utf8')))).toEqual([]);
});

test('the one limit is for a test that hangs, minutes away, and holds in every project', async () => {
  expect(NEVER_COMES).toBeGreaterThanOrEqual(60_000);
  expect(HANGS).toBeGreaterThan(NEVER_COMES);
  const { default: config } = await import('../../vitest.config.ts');
  const { projects = [], testTimeout, hookTimeout } = config.test ?? {};
  expect({ testTimeout, hookTimeout }).toEqual({ testTimeout: HANGS, hookTimeout: HANGS });
  expect(projects.length).toBeGreaterThan(5);
  for (const project of projects) expect(project).toMatchObject({ extends: true });
});

test('waiting for something has the same patience as a test', async () => {
  // Vitest itself gives up after a second.
  let asked = 0;
  await vi.waitFor(() => {
    asked++;
    if (asked < 25) throw new Error('not yet');
  });
  expect(asked).toBe(25);
});
