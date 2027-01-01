import { kindOf } from './needs.ts';

/** What stands where, before the browser tests of a batch run on Linux. */
export interface Batch {
  readonly branch: string;
  /** Whether everything is in a commit. */
  readonly isClean: boolean;
  /** The commit here. */
  readonly head: string;
  /** The commit of this branch on GitHub, if it has one. */
  readonly pushed: string | undefined;
  /** Whether the branch holds all of "main" on GitHub. */
  readonly holdsMain: boolean;
}

/** Why these tests would say nothing about the pull request that follows. Undefined if they would. */
export function batchProblem(batch: Batch): string | undefined {
  const { branch, isClean, head, pushed, holdsMain } = batch;
  if (branch === '' || branch === 'main') return 'Be on the branch of the batch.';
  if (!isClean) return 'Commit all changes first.';
  // Only such a branch can be merged, and the pull request tests it together with "main".
  if (!holdsMain) return 'Merge "main" into the branch first.';
  if (pushed !== head)
    return `${pushed === undefined ? 'The branch is not on GitHub' : 'GitHub has another commit of this branch'}. Run "pnpm push:checked" first.`;
  return undefined;
}

/** Whether the change calls for browser tests at all (scripts/ci/needs.ts). */
export const needsBatch = (files: readonly string[]): boolean => kindOf(files) === 'code';

/** As "run-name" in batch.yml writes it. */
export const batchTitle = (commit: string) => `Batch ${commit}`;
