import { expect, test } from 'vitest';
import { browserCounts, pushProblem, unitCounts, type CheckResult } from './push-check.ts';

const unit = { numPassedTests: 5, numFailedTests: 0, numFailedTestSuites: 0, success: true };
const stats = { expected: 7, unexpected: 0, flaky: 0, skipped: 2 };
const browser = { stats, errors: [], suites: [] };

test('counts what passed and what failed, from the result of the unit tests', () => {
  expect(unitCounts(JSON.stringify(unit))).toEqual({ passed: 5, failed: 0 });
  expect(unitCounts(JSON.stringify({ ...unit, numFailedTests: 3, success: false }))).toEqual({
    passed: 5,
    failed: 3,
  });
});

test('a test file that cannot start counts, although none of its tests failed', () => {
  const broken = { ...unit, numFailedTestSuites: 1, success: false };
  expect(unitCounts(JSON.stringify(broken)).failed).toBe(1);
  expect(unitCounts(JSON.stringify({ ...unit, success: false })).failed).toBe(1);
});

test('counts the browser tests, and errors outside of a test', () => {
  const counts = { passed: 7, failed: 0, skipped: 2, unsteady: 0 };
  expect(browserCounts(JSON.stringify(browser))).toEqual(counts);
  const red = { ...browser, stats: { ...browser.stats, unexpected: 21 } };
  expect(browserCounts(JSON.stringify(red)).failed).toBe(21);
  expect(browserCounts(JSON.stringify({ ...browser, errors: [{}] })).failed).toBe(1);
});

test('a test that failed and then passed alone is no failure, and is named', () => {
  const flaky = { status: 'flaky', annotations: [], results: [{ annotations: [] }] };
  const specs = [{ title: 'a hint', file: 'merge.spec.ts', tests: [flaky] }];
  const report = {
    ...browser,
    stats: { ...browser.stats, flaky: 1 },
    suites: [{ title: 'merge.spec.ts', specs }],
  };
  // What no run leaves out: reporter.test.ts, with a real report.
  expect(browserCounts(JSON.stringify(report))).toMatchObject({
    passed: 8,
    failed: 0,
    unsteady: 1,
  });
});

test.each(['', '{', '{}', '{"stats":{}}', 'null'])(
  'a result that says nothing is an error: %s',
  (text) => {
    expect(() => unitCounts(text)).toThrow();
    expect(() => browserCounts(text)).toThrow();
  },
);

test('unsteady tests that the report counts and does not name are an error', () => {
  const report = { ...browser, stats: { ...browser.stats, flaky: 1 } };
  expect(() => browserCounts(JSON.stringify(report))).toThrow(/does not name/);
});

test('a run without a single test is no success', () => {
  expect(() => unitCounts(JSON.stringify({ ...unit, numPassedTests: 0 }))).toThrow();
  const none = { ...browser, stats: { ...browser.stats, expected: 0 } };
  expect(() => browserCounts(JSON.stringify(none))).toThrow();
});

const branch = 's45-merge';
const good: CheckResult = {
  tree: 'abc',
  unit: { passed: 5, failed: 0 },
  browser: { passed: 7, failed: 0, skipped: 2 },
};

test('code goes out only with a result for exactly these files, and no failure in it', () => {
  const files = ['CLAUDE.md', 'apps/web/src/lib/site.ts'];
  expect(pushProblem({ branch, files, tree: 'abc', result: good })).toBeUndefined();
  expect(pushProblem({ branch, files, tree: 'abc', result: undefined })).toMatch(/not checked/);
  expect(pushProblem({ branch, files, tree: 'other', result: good })).toMatch(/not checked/);
  const red = { ...good, browser: { passed: 7, failed: 21, skipped: 2 } };
  expect(pushProblem({ branch, files, tree: 'abc', result: red })).toMatch(/21 failed/);
  const redUnit = { ...good, unit: { passed: 5, failed: 1 } };
  expect(pushProblem({ branch, files, tree: 'abc', result: redUnit })).toMatch(/1 failed/);
  expect(
    pushProblem({ branch, files, tree: 'abc', result: { ...good, browser: undefined } }),
  ).toBeUndefined();
});

test('documents alone need no check, and neither does a push without changes', () => {
  const files = ['CLAUDE.md', 'docs/sessions/S34-report.md', 'docs/studies/hidden-data.md'];
  expect(pushProblem({ branch, files, tree: 'abc', result: undefined })).toBeUndefined();
  expect(pushProblem({ branch, files: [], tree: 'abc', result: undefined })).toBeUndefined();
  // Tests read this one.
  expect(
    pushProblem({ branch, files: ['docs/KEYWORDS.md'], tree: 'abc', result: undefined }),
  ).toBeDefined();
  expect(
    pushProblem({
      branch,
      files: ['docs/KEYWORDS.md'],
      tree: 'abc',
      result: { ...good, browser: undefined },
    }),
  ).toBeUndefined();
});

test('the branch of a report takes only files that no test reads, however well they were checked', () => {
  const report = ['docs/sessions/S45-report.md', 'PROJECT_STATE.md', 'DECISIONS.md', 'CLAUDE.md'];
  for (const name of ['s45-report', 's45-report2']) {
    const push = { branch: name, tree: 'abc', result: good };
    expect(pushProblem({ ...push, files: report, result: undefined })).toBeUndefined();
    // As in the pull request of the report of S44.
    expect(pushProblem({ ...push, files: [...report, 'docs/KEYWORDS.md'] })).toBe(
      'Tests read docs/KEYWORDS.md, so it does not belong to a report. Put it into the pull request with the code.',
    );
    expect(pushProblem({ ...push, files: ['package.json'] })).toMatch(/package\.json/);
  }
  // The name of a branch that is about reports.
  const other = { branch: 's45-report-page', tree: 'abc', result: good };
  expect(pushProblem({ ...other, files: ['docs/KEYWORDS.md'] })).toBeUndefined();
});
