import { exampleSettings as settings } from '@pdf-tools/config/example';
import { expect, test } from 'vitest';
import { productionPlan } from './production-plan.ts';

const confirm = '--confirm=shell.pdf-tools.example';

test('goes live only with the name of the site typed out', () => {
  expect(productionPlan([confirm], settings)).toEqual({ settings, dryRun: false, example: false });
  expect(() => productionPlan([], settings)).toThrow(/--confirm=shell\.pdf-tools\.example/);
  expect(() => productionPlan(['--confirm=other.example'], settings)).toThrow(/--confirm=shell/);
  expect(() => productionPlan(['--confirm'], settings)).toThrow(/--confirm=shell/);
});

test('a dry run needs no confirmation', () => {
  expect(productionPlan(['--dry-run'], settings)).toEqual({
    settings,
    dryRun: true,
    example: false,
  });
});

test.each([[[confirm]], [['--dry-run']]])('refuses while the domain is not set: %j', (args) => {
  for (const missing of ['SHELL_ORIGIN', 'TOOL_ORIGIN']) {
    const partial = Object.fromEntries(
      Object.entries(settings).filter(([name]) => name !== missing),
    );
    expect(() => productionPlan(args, partial)).toThrow(new RegExp(`${missing}.*LAUNCH\\.md`, 's'));
  }
});

test('the example site can be tried out, and never published', () => {
  expect(productionPlan(['--dry-run', '--example'], {})).toEqual({
    settings,
    dryRun: true,
    example: true,
  });
  expect(() => productionPlan(['--example', confirm], {})).toThrow(/--dry-run/);
});

test('the example site has every language of the public one, so that CI builds them all', () => {
  const file = { ...settings, SITE_NAME: 'The real one', SITE_LOCALES: 'en,ar,it' };
  expect(productionPlan(['--dry-run', '--example'], file).settings).toEqual({
    ...settings,
    SITE_LOCALES: 'en,ar,it',
  });
});

test('refuses an option that it does not know, rather than ignore it', () => {
  expect(() => productionPlan(['--dry-run', '--dryrun'], settings)).toThrow(/--dryrun/);
});

test('may take the browser tests from CI, which changes nothing else in the plan', () => {
  const plan = productionPlan([confirm], settings);
  expect(productionPlan([confirm, '--browser-tests-from-ci'], settings)).toEqual(plan);
});
