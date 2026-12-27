import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';

export type LiveSite = 'staging' | 'production';

/** A run of "Live checks", as "gh run list" reports it. */
export interface CheckRun {
  readonly databaseId: number;
  readonly displayTitle: string;
  readonly status: string;
  readonly conclusion: string;
}

const WORKFLOW = 'live.yml';

/** The name of a run, as "run-name" in the workflow writes it. */
export const checkTitle = (site: LiveSite, commit: string) => `smoke of ${site} ${commit}`;

/** Why a version must not go public, from the checks of staging, newest first, if at all. */
export function stagingProblem(
  runs: readonly CheckRun[],
  commits: readonly string[],
): string | undefined {
  const titles = commits.map((commit) => checkTitle('staging', commit));
  const newest = runs.find(({ displayTitle }) => titles.includes(displayTitle));
  if (newest === undefined) return 'The check of staging has not run for this version.';
  if (newest.status !== 'completed') return 'The check of staging is not finished.';
  if (newest.conclusion !== 'success') return 'The check of staging did not pass.';
  return undefined;
}

function gh(...args: string[]): string | undefined {
  const { status, stdout } = spawnSync('gh', args, { encoding: 'utf8' });
  return status === 0 ? stdout : undefined;
}

/** The last runs, newest first. */
export function checkRuns(): readonly CheckRun[] {
  const list = gh(
    'run',
    'list',
    `--workflow=${WORKFLOW}`,
    '--limit=50',
    '--json=databaseId,displayTitle,status,conclusion',
  );
  if (list === undefined) throw new Error('GitHub did not answer. Run "gh auth status".');
  return JSON.parse(list) as CheckRun[];
}

/**
 * Starts the short checks of a deployed site on GitHub, whose connection to it is sound, and waits for
 * them. Says why the site is not good, or nothing.
 */
export async function checkOnGitHub(
  site: LiveSite,
  commit: string,
  ref: string,
): Promise<string | undefined> {
  const title = checkTitle(site, commit);
  const known = new Set(checkRuns().map(({ databaseId }) => databaseId));
  const fields = [`site=${site}`, 'suite=smoke', `commit=${commit}`].flatMap((one) => ['-f', one]);
  if (gh('workflow', 'run', WORKFLOW, `--ref=${ref}`, ...fields) === undefined) {
    return 'GitHub did not start the check.';
  }
  const start = Date.now();
  let shown = false;
  // The workflow has a limit of its own. This one is for a run that never appears.
  while (Date.now() - start < 60 * 60_000) {
    await setTimeout(8_000);
    let run: CheckRun | undefined;
    try {
      run = checkRuns().find((one) => one.displayTitle === title && !known.has(one.databaseId));
    } catch {
      // One lost answer decides nothing.
      continue;
    }
    if (run === undefined) {
      if (Date.now() - start > 180_000) return 'The check did not appear on GitHub.';
      continue;
    }
    if (!shown) {
      shown = true;
      const url = gh('run', 'view', String(run.databaseId), '--json=url', '--jq=.url');
      console.log(`Checking ${site} on GitHub: ${url?.trim() ?? String(run.databaseId)}`);
    }
    if (run.status !== 'completed') continue;
    const minutes = ((Date.now() - start) / 60_000).toFixed(1);
    if (run.conclusion !== 'success') return `The check of ${site} on GitHub did not pass.`;
    console.log(`The check of ${site} passed on GitHub, after ${minutes} minutes.`);
    return undefined;
  }
  return 'The check did not end within an hour.';
}
