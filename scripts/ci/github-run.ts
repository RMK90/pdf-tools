import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';

/** Starts a workflow on GitHub and waits for it: the checks of a deployment, and those of a batch. */

/** A run, as "gh run list" reports it. */
export interface Run {
  readonly databaseId: number;
  readonly displayTitle: string;
  readonly status: string;
  readonly conclusion: string;
}

function gh(...args: string[]): string | undefined {
  const { status, stdout } = spawnSync('gh', args, { encoding: 'utf8' });
  return status === 0 ? stdout : undefined;
}

/** GitHub knows a workflow once its file is on "main". Before that it has no runs, and asking for them is an error. */
export const isOnMain = (workflow: string): boolean =>
  spawnSync('git', ['cat-file', '-e', `origin/main:.github/workflows/${workflow}`]).status === 0;

/** The last runs of a workflow, newest first. */
export function lastRuns(workflow: string): readonly Run[] {
  const list = gh(
    'run',
    'list',
    `--workflow=${workflow}`,
    '--limit=50',
    '--json=databaseId,displayTitle,status,conclusion',
  );
  if (list === undefined) throw new Error('GitHub did not answer. Run "gh auth status".');
  return JSON.parse(list) as Run[];
}

interface Wanted {
  /** The name of its file. */
  readonly workflow: string;
  /** What its "run-name" makes of the fields. So the run that was started here is known among others. */
  readonly title: string;
  /** The branch whose workflow runs. */
  readonly ref: string;
  readonly fields: Readonly<Record<string, string>>;
  /** For people, as in "check of staging". */
  readonly what: string;
}

/** Says why it did not pass, or nothing. */
export async function runOnGitHub(wanted: Wanted): Promise<string | undefined> {
  const { workflow, title, ref, fields, what } = wanted;
  const known = new Set(lastRuns(workflow).map(({ databaseId }) => databaseId));
  const given = Object.entries(fields).flatMap(([name, value]) => ['-f', `${name}=${value}`]);
  if (gh('workflow', 'run', workflow, `--ref=${ref}`, ...given) === undefined) {
    return `GitHub did not start the ${what}.`;
  }
  const start = Date.now();
  let shown = false;
  // The workflow has a limit of its own. This one is for a run that never appears.
  while (Date.now() - start < 60 * 60_000) {
    await setTimeout(8_000);
    let run: Run | undefined;
    try {
      run = lastRuns(workflow).find(
        (one) => one.displayTitle === title && !known.has(one.databaseId),
      );
    } catch {
      // One lost answer decides nothing.
      continue;
    }
    if (run === undefined) {
      if (Date.now() - start > 180_000) return `The ${what} did not appear on GitHub.`;
      continue;
    }
    if (!shown) {
      shown = true;
      const url = gh('run', 'view', String(run.databaseId), '--json=url', '--jq=.url');
      console.log(`The ${what} runs on GitHub: ${url?.trim() ?? String(run.databaseId)}`);
    }
    if (run.status !== 'completed') continue;
    const minutes = ((Date.now() - start) / 60_000).toFixed(1);
    if (run.conclusion !== 'success')
      return `The ${what} on GitHub did not pass, after ${minutes} minutes.`;
    console.log(`The ${what} passed on GitHub, after ${minutes} minutes.`);
    return undefined;
  }
  return `The ${what} did not end within an hour.`;
}
