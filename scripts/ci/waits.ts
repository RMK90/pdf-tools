import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { isOnMain } from './github-run.ts';
import { tableOfWaits, waitsOf, type PullRun } from './waits-table.ts';

/**
 * What the checks of pull requests cost, for the report of a session (docs/TESTING.md, "What the checks cost"): the
 * runs of each branch, those that were red at first, their minutes, and the time from its first push to a green run.
 *
 *   node scripts/ci/waits.ts --since=2027-01-01
 */
const since = process.argv[2]?.replace(/^--since=/, '') ?? '';
if (!/^\d{4}-\d\d-\d\d(T[\d:]+Z)?$/.test(since))
  throw new Error('Name the day: node scripts/ci/waits.ts --since=2027-01-01');

async function ask<Answer>(address: string): Promise<Answer> {
  const { stdout } = await promisify(execFile)('gh', ['api', `repos/{owner}/{repo}/${address}`], {
    maxBuffer: 2 ** 26,
  });
  return JSON.parse(stdout) as Answer;
}

interface Found {
  readonly id: number;
  readonly head_branch: string;
  readonly run_attempt: number;
}
interface Tried {
  readonly conclusion: string | null;
  readonly run_started_at: string;
  readonly updated_at: string;
}

/** All tries of all runs of a workflow. */
async function runsOf(workflow: PullRun['workflow']): Promise<PullRun[]> {
  const all: Found[] = [];
  if (!isOnMain(`${workflow}.yml`)) return [];
  for (let page = 1; ; page++) {
    const { workflow_runs: runs } = await ask<{ workflow_runs: readonly Found[] }>(
      `actions/workflows/${workflow}.yml/runs?per_page=100&page=${String(page)}&created=${encodeURIComponent(`>=${since}`)}`,
    );
    all.push(...runs);
    if (runs.length < 100) break;
  }
  const tries = all.flatMap(({ id, head_branch: branch, run_attempt: count }) =>
    Array.from({ length: count }, async (_, at) => {
      const one = await ask<Tried>(`actions/runs/${String(id)}/attempts/${String(at + 1)}`);
      const { conclusion, run_started_at: started, updated_at: ended } = one;
      return { workflow, id, branch, conclusion, started, ended };
    }),
  );
  return Promise.all(tries);
}

// GitHub remembers when a branch came, also after it is gone.
const created = await ask<readonly { readonly ref: string; readonly timestamp: string }[]>(
  'activity?activity_type=branch_creation&per_page=100',
);
const pushed = new Map(
  created.map(({ ref, timestamp }) => [ref.replace('refs/heads/', ''), timestamp]),
);
const runs = [...(await runsOf('ci')), ...(await runsOf('batch'))];
console.log(`Since ${since}.\n\n${tableOfWaits(waitsOf(runs, pushed))}`);
