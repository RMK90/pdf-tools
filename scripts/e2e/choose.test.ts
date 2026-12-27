import { readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { chooseSpecs, siteSpecs } from './choose.ts';

const specs = readdirSync('e2e').filter((name) => name.endsWith('.spec.ts'));

test('a test file runs itself, and a text runs nothing', () => {
  expect(chooseSpecs(['e2e/merge.spec.ts', 'docs/sessions/S1-report.md'])).toEqual([
    'merge.spec.ts',
  ]);
  expect(chooseSpecs(['PROJECT_STATE.md'])).toEqual([]);
});

test('a helper or a made document runs the tests that use it, through other helpers too', () => {
  expect(chooseSpecs(['e2e/google-ads.ts'])).toContain('ads-on.spec.ts');
  expect(chooseSpecs(['e2e/google-ads.ts'])).not.toContain('merge.spec.ts');
  // e2e/tool-files.ts takes its pictures from there.
  expect(chooseSpecs(['fixtures/pictures.ts'])).toContain('crop-image.spec.ts');
  expect(chooseSpecs(['e2e/frame.ts'])).toContain('password.spec.ts');
});

test('the site runs the tests of its pages, with the builds with ads', () => {
  const chosen = chooseSpecs(['apps/web/src/layouts/Base.astro']);
  expect(chosen).toEqual(
    expect.arrayContaining(['ads.spec.ts', 'ads-on.spec.ts', 'shell-policy.spec.ts']),
  );
  expect(chosen).not.toContain('redact.spec.ts');
  expect(siteSpecs.filter((name) => !specs.includes(name))).toEqual([]);
});

test.each([
  ['a shared package', ['packages/ui/src/icon.tsx']],
  ['the tool frame', ['apps/tool-frame/src/operations.ts']],
  ['a package version', ['pnpm-lock.yaml']],
  ['the settings of the browser tests', ['playwright.config.ts']],
  ['a place that nobody has thought about', ['new/thing.ts', 'e2e/merge.spec.ts']],
])('%s runs everything', (_name, files) => {
  expect(chooseSpecs(files)).toBe('all');
});

test('scripts and workflows have unit tests, and run only what imports them', () => {
  expect(chooseSpecs(['.github/workflows/ci.yml', 'scripts/deploy/steps.ts'])).toEqual([]);
  expect(chooseSpecs(['scripts/bench/trace.ts'])).toEqual(['stall-trace.spec.ts']);
  expect(chooseSpecs(['docs/THIRD_PARTY.md'])).toEqual(['notices.spec.ts']);
});
