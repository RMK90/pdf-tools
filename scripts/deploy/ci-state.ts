/** A run of a workflow, as "gh run list" reports it. */
export interface WorkflowRun {
  readonly name: string;
  readonly status: string;
  readonly conclusion: string;
}

/** Why a commit must not go live, from its runs on "main", newest first. Undefined when it may. */
export function ciProblem(runs: readonly WorkflowRun[]): string | undefined {
  const newest = runs.find(({ name }) => name === 'CI');
  if (newest === undefined) return 'CI has not run for this commit on "main".';
  if (newest.status !== 'completed') return 'CI is not finished for this commit on "main".';
  if (newest.conclusion !== 'success') return 'CI did not pass for this commit on "main".';
  return undefined;
}
