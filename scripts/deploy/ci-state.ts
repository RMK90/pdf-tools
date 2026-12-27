/** A run of a workflow, as "gh run list" reports it. */
export interface WorkflowRun {
  readonly name: string;
  readonly status: string;
  readonly conclusion: string;
}

/** A commit on "main": its files, and the last commit of the pull request that it merged. */
export interface Merge {
  /** Git's name for the files of a commit. Two commits with the same one hold the same files. */
  readonly tree: string;
  readonly head: { readonly commit: string; readonly tree: string } | undefined;
}

/**
 * The commit whose tests speak for a merge. CI runs for the pull request and not again after the
 * merge, so the merge must hold exactly the files that were tested (D-145).
 */
export function testedCommit({ tree, head }: Merge): string {
  if (head === undefined) throw new Error('This commit was not merged from a pull request.');
  if (head.tree !== tree) {
    throw new Error('This commit has other files than its pull request, so CI has not tested it.');
  }
  return head.commit;
}

/** Why a commit must not go live, from the runs for its pull request, newest first, if at all. */
export function ciProblem(runs: readonly WorkflowRun[]): string | undefined {
  const newest = runs.find(({ name }) => name === 'CI');
  if (newest === undefined) return 'CI has not run for the pull request of this commit.';
  if (newest.status !== 'completed')
    return 'CI is not finished for the pull request of this commit.';
  if (newest.conclusion !== 'success')
    return 'CI did not pass for the pull request of this commit.';
  return undefined;
}

export const FROM_CI = '--browser-tests-from-ci';

/**
 * Whether a deployment leaves out its own browser tests. Only when asked to, and only for a commit that
 * CI found good. Otherwise it says why not, and nothing is published.
 */
export function skipsBrowserTests(
  args: readonly string[],
  runs: () => readonly WorkflowRun[],
): boolean {
  if (!args.includes(FROM_CI)) return false;
  const problem = ciProblem(runs());
  if (problem !== undefined) throw new Error(`${problem} Run without ${FROM_CI}, or wait for CI.`);
  return true;
}
