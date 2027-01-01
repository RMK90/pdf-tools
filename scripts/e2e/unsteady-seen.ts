import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { isOnMain } from '../ci/github-run.ts';
import { git } from '../git/git.ts';
import { unsteadyHere } from './unsteady-here.ts';
import { readLines, sightingsIn, UNSTEADY_TITLE, type Sighting } from './unsteady-list.ts';

/** Where unsteady tests are found: in the notes of the runs on GitHub, and in the file of this computer. */

/** The list, with the causes, which are written by hand. */
export const LIST = 'docs/sessions/unsteady.json';

const ask = async (address: string): Promise<unknown> => {
  const { stdout } = await promisify(execFile)('gh', ['api', `repos/{owner}/{repo}/${address}`], {
    maxBuffer: 2 ** 26,
  });
  return JSON.parse(stdout);
};

interface Run {
  readonly id: number;
  readonly html_url: string;
  readonly run_attempt: number;
}
interface Job {
  readonly id: number;
  readonly name: string;
}
interface Note {
  readonly title: string;
  readonly message: string;
}

/** All tries of a run, and in each the notes of its browser jobs. */
async function inRun({ id, html_url, run_attempt }: Run): Promise<Sighting[]> {
  const tries = Array.from({ length: run_attempt }, (_, at) =>
    ask(`actions/runs/${String(id)}/attempts/${String(at + 1)}/jobs?per_page=100`),
  );
  const jobs = ((await Promise.all(tries)) as { jobs: readonly Job[] }[])
    .flatMap((one) => one.jobs)
    // A later try names the jobs that it did not run again as well.
    .filter(({ id: job, name }, at, all) => {
      return /^(e2e|batch) \(/.test(name) && all.findIndex((one) => one.id === job) === at;
    });
  const notes = await Promise.all(
    jobs.map((job) => ask(`check-runs/${String(job.id)}/annotations?per_page=50`)),
  );
  return (notes as (readonly Note[])[])
    .flat()
    .filter(({ title }) => title === UNSTEADY_TITLE)
    .flatMap(({ message }) => readLines(message).map((one) => ({ ...one, where: html_url })));
}

async function onGitHub(since: string): Promise<Sighting[]> {
  const found: Sighting[] = [];
  for (const workflow of ['ci.yml', 'batch.yml', 'weekly.yml'].filter(isOnMain)) {
    const { workflow_runs: runs } = (await ask(
      `actions/workflows/${workflow}/runs?per_page=100&created=${encodeURIComponent(`>=${since}`)}`,
    )) as { workflow_runs: readonly Run[] };
    for (const one of runs) found.push(...(await inRun(one)));
  }
  return found;
}

/** The day of the last report, without one that is written now. What is older is in the list. */
export function lastReport(except?: string): string {
  const day = git(
    'log',
    '-1',
    '--format=%cI',
    '--',
    'docs/sessions/S*-report.md',
    ...(except === undefined ? [] : [`:!docs/sessions/${except}-report.md`]),
  ).slice(0, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) throw new Error('There is no report');
  return day;
}

export const sightingsSince = async (day: string): Promise<Sighting[]> => [
  ...(await onGitHub(day)),
  ...sightingsIn(unsteadyHere.read(), day),
];
