import { unread } from '../ci/text-only.ts';

/** Whether a branch may be pushed (D-178). The counts come from what the test runners wrote themselves. */

export interface Counts {
  readonly passed: number;
  readonly failed: number;
  readonly skipped?: number;
}

export interface CheckResult {
  /** Of the files that were tested, as git names them. */
  readonly tree: string;
  readonly unit: Counts;
  /** Undefined where the change calls for no browser test. */
  readonly browser: Counts | undefined;
}

type Fields = Readonly<Record<string, unknown>>;

function fieldsOf(value: unknown): Fields {
  if (typeof value !== 'object' || value === null)
    throw new Error('The test result is not readable');
  return value as Fields;
}

function numberIn(fields: Fields, name: string): number {
  const value = fields[name];
  if (typeof value !== 'number') throw new Error(`The test result has no "${name}"`);
  return value;
}

function some(counts: Counts): Counts {
  if (counts.passed + counts.failed === 0) throw new Error('No test ran');
  return counts;
}

/** From the JSON report of Vitest. */
export function unitCounts(text: string): Counts {
  const report = fieldsOf(JSON.parse(text));
  const failed = numberIn(report, 'numFailedTests');
  // A file that cannot start has no failed test, and neither has an error between tests.
  const others = Math.max(numberIn(report, 'numFailedTestSuites'), report.success === true ? 0 : 1);
  return some({ passed: numberIn(report, 'numPassedTests'), failed: failed > 0 ? failed : others });
}

/** From the JSON report of Playwright. */
export function browserCounts(text: string): Counts {
  const report = fieldsOf(JSON.parse(text));
  const stats = fieldsOf(report.stats);
  if (!Array.isArray(report.errors)) throw new Error('The test result has no "errors"');
  return some({
    passed: numberIn(stats, 'expected'),
    failed: numberIn(stats, 'unexpected') + numberIn(stats, 'flaky') + report.errors.length,
    skipped: numberIn(stats, 'skipped'),
  });
}

interface Push {
  /** What the branch changes. */
  readonly files: readonly string[];
  readonly tree: string;
  readonly result: CheckResult | undefined;
}

/** Why these files may not be pushed. Undefined if they may. */
export function pushProblem({ files, tree, result }: Push): string | undefined {
  // Documents that no build and no test reads.
  if (files.every((file) => unread.some((pattern) => pattern.test(file)))) return undefined;
  if (result?.tree !== tree) return 'These files were not checked.';
  const failed = result.unit.failed + (result.browser?.failed ?? 0);
  return failed === 0 ? undefined : `${String(failed)} failed in the check of these files.`;
}
