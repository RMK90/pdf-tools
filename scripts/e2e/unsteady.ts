import { execFile } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { git } from '../git/git.ts';
import {
  addSightings,
  readLines,
  sightingsIn,
  tableOf,
  UNSTEADY_TITLE,
  type Sighting,
  type UnsteadyList,
} from './unsteady-list.ts';
import { unsteadyHere } from './unsteady-here.ts';

/**
 * The tests that failed and then passed alone, for the report of a session (docs/TESTING.md, "An unsteady test"):
 * from the runs on GitHub since the last report and from the runs on this computer. Keeps them in LIST, and says
 * which ones have to be mended now.
 *
 *   pnpm test:unsteady S45
 *   pnpm test:unsteady S45 --since=2026-12-31
 */
const LIST = 'docs/sessions/unsteady.json';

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
      return /^e2e \(/.test(name) && all.findIndex((one) => one.id === job) === at;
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
  for (const workflow of ['ci.yml', 'weekly.yml']) {
    const { workflow_runs: runs } = (await ask(
      `actions/workflows/${workflow}/runs?per_page=100&created=${encodeURIComponent(`>=${since}`)}`,
    )) as { workflow_runs: readonly Run[] };
    for (const one of runs) found.push(...(await inRun(one)));
  }
  return found;
}

const [session, sinceText] = [process.argv[2] ?? '', process.argv[3]?.replace(/^--since=/, '')];
if (!/^S\d+$/.test(session)) throw new Error('Name the session: pnpm test:unsteady S45');
// Not this session's own report, when that is written already.
const since =
  sinceText ??
  git(
    'log',
    '-1',
    '--format=%cI',
    '--',
    'docs/sessions/S*-report.md',
    `:!docs/sessions/${session}-report.md`,
  ).slice(0, 10);
if (!/^\d{4}-\d\d-\d\d$/.test(since)) throw new Error(`Not a day: ${since}`);

const known: UnsteadyList = existsSync(LIST)
  ? (JSON.parse(readFileSync(LIST, 'utf8')) as UnsteadyList)
  : { tests: [] };
const seen = [...(await onGitHub(since)), ...sightingsIn(unsteadyHere.read(), since)];
const list = addSightings(known, session, seen);
writeFileSync(LIST, `${JSON.stringify(list, null, 2)}\n`);
console.log(`Since ${since}. The list is in ${LIST}.\n\n${tableOf(list, session)}`);
