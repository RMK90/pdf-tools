import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { git } from './git.ts';
import { browserCounts, unitCounts, type CheckResult } from './push-check.ts';

/** Where the last check keeps its result: inside ".git", so that no commit can hold it. */

export { git };

const folder = () => path.resolve(git('rev-parse', '--git-path', 'push-check'));
/** The reports, which the test runners write. */
export const reports = () => ({
  unit: path.join(folder(), 'unit.json'),
  browser: path.join(folder(), 'browser.json'),
});
/** Which browser tests have passed with which files (scripts/e2e/passes.ts). It outlives a check. */
export const passesHere = () => path.resolve(git('rev-parse', '--git-path', 'browser-passes.json'));
const resultFile = () => path.join(folder(), 'result.json');

export const treeOf = (commit: string): string => git('rev-parse', `${commit}^{tree}`);
/** The files that are tested, or undefined when some of them are in no commit. */
export const cleanTree = (): string | undefined =>
  git('status', '--porcelain') === '' ? treeOf('HEAD') : undefined;

/** What a commit has that "main" on GitHub does not. */
export function changedFiles(commit: string): string[] {
  const base = git('merge-base', 'origin/main', commit);
  return git('diff', '--name-only', '--no-renames', '-z', base, commit).split('\0').filter(Boolean);
}

/** Nothing of an earlier run may count for this one. */
export function forgetResult(): void {
  rmSync(folder(), { recursive: true, force: true });
  mkdirSync(folder(), { recursive: true });
}

/** Reads the reports, and keeps their counts if they are about one commit. */
export function keepResult(tree: string | undefined, hasBrowser: boolean): CheckResult {
  const { unit, browser } = reports();
  const result = {
    tree: tree !== undefined && tree === cleanTree() ? tree : '',
    unit: unitCounts(readFileSync(unit, 'utf8')),
    browser: hasBrowser ? browserCounts(readFileSync(browser, 'utf8')) : undefined,
  };
  writeFileSync(resultFile(), JSON.stringify(result));
  return result;
}

export const lastResult = (): CheckResult | undefined =>
  existsSync(resultFile())
    ? (JSON.parse(readFileSync(resultFile(), 'utf8')) as CheckResult)
    : undefined;
