import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { git } from '../git/git.ts';
import { contentsOf, keepPasses, keysFor, readPasses, type Tested } from './passes.ts';

// The files as they are here, also those that are in no commit yet.
const contents = new Map(
  git('ls-files', '--cached', '--others', '--exclude-standard')
    .split('\n')
    .filter((file) => existsSync(file))
    .map((file) => [file, 'as it is']),
);
const merge: Tested = {
  file: 'merge.spec.ts',
  title: 'a title',
  project: 'chromium',
  settings: {},
};
const word = (changed: readonly string[], env: NodeJS.ProcessEnv = {}, one = merge) =>
  keysFor(new Map([...contents, ...changed.map((file) => [file, 'other'] as const)]), env)(one);
const known = word([]);

test('git names every file of a commit with what it holds', () => {
  expect(contentsOf('HEAD').get('package.json')).toMatch(/^100644 blob [0-9a-f]{40}$/);
});

describe('the word for what a browser test was tested with', () => {
  test.each([
    'docs/TESTING.md',
    'docs/KEYWORDS.md',
    'e2e/split.spec.ts',
    'scripts/ci/needs.test.ts',
    'scripts/corpus/run.ts',
    '.github/workflows/weekly.yml',
  ])('stays the same after a change of %s', (file) => {
    expect(contents.has(file)).toBe(true);
    expect(word([file])).toBe(known);
  });

  test.each([
    // The test and what it imports.
    'e2e/merge.spec.ts',
    'e2e/frame.ts',
    // What the sites are built from.
    'apps/web/astro.config.ts',
    'apps/tool-frame/src/operations.ts',
    'packages/ui/src/tokens.css',
    'packages/i18n/src/locales.ts',
    'docs/THIRD_PARTY.md',
    'pnpm-lock.yaml',
    'package.json',
    '.node-version',
    // What serves and runs them.
    'scripts/static-server/serve.ts',
    'playwright.config.ts',
    'scripts/e2e/failed-tests.ts',
    'fixtures/pdf.ts',
  ])('is another one after a change of %s', (file) => {
    expect(contents.has(file)).toBe(true);
    expect(word([file])).not.toBe(known);
  });

  test('is another one for a new file that no rule knows, and for one that is gone', () => {
    expect(word(['new-folder/new.txt'])).not.toBe(known);
    const fewer = new Map(contents);
    fewer.delete('LICENSE');
    expect(keysFor(fewer, {})(merge)).not.toBe(known);
  });

  test('is another one in other surroundings, and for another test or browser', () => {
    expect(word([], { ImageVersion: '20261201.1' })).not.toBe(known);
    expect(word([], { E2E_PORTS: '100' })).not.toBe(known);
    expect(word([], { FEATURE_ADS: 'true' })).not.toBe(known);
    expect(word([], {}, { ...merge, title: 'another' })).not.toBe(known);
    expect(word([], {}, { ...merge, project: 'mobile' })).not.toBe(known);
    expect(word([], {}, { ...merge, settings: { colorScheme: 'dark' } })).not.toBe(known);
  });

  test('is none where a file that the test imports is in no commit', () => {
    const fewer = new Map(contents);
    fewer.delete('e2e/frame.ts');
    expect(() => keysFor(fewer, {})(merge)).toThrow('e2e/frame.ts is in no commit');
  });
});

describe('the file that holds the passes', () => {
  const folder = mkdtempSync(path.join(tmpdir(), 'passes-'));
  afterAll(() => {
    rmSync(folder, { recursive: true });
  });
  const file = path.join(folder, 'inner/passes.json');
  const [a, b] = ['a'.repeat(64), 'b'.repeat(64)];
  const now = Date.parse('2026-12-31T12:00:00Z');
  const DAY = 24 * 60 * 60 * 1000;

  test('adds to what is there, and forgets after a week', () => {
    expect(readPasses(file, now).size).toBe(0);
    keepPasses(file, [a], now);
    keepPasses(file, [b], now + 5 * DAY);
    expect([...readPasses(file, now + 5 * DAY).keys()]).toEqual([a, b]);
    expect([...readPasses(file, now + 8 * DAY).keys()]).toEqual([b]);
    keepPasses(file, [], now + 8 * DAY);
    expect(readFileSync(file, 'utf8')).not.toContain(a);
  });

  test.each([
    '',
    '[]',
    'null',
    '{"version":0,"passes":{}}',
    `{"version":1,"passes":{"${a}":"no day"}}`,
    `{"version":1,"passes":{"${a}":"2027-06-01"}}`,
    `{"version":1,"passes":{"${a}":true}}`,
    `{"version":1,"passes":{"short":"2026-12-31"}}`,
    `{"version":1,"passes":null}`,
  ])('says nothing when it holds %s', (text) => {
    writeFileSync(file, text);
    expect(readPasses(file, now).size).toBe(0);
  });
});
