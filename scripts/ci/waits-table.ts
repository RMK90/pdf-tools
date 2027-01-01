/** One try of a run on GitHub for a branch. */
export interface PullRun {
  /** "ci" for the checks of a pull request, "batch" for the browser tests before it. */
  readonly workflow: 'ci' | 'batch';
  readonly id: number;
  readonly branch: string;
  /** Null while it runs. */
  readonly conclusion: string | null;
  readonly started: string;
  readonly ended: string;
}

export interface Wait {
  readonly branch: string;
  /** Runs for the pull request that came to an end, and tries of them. Those that a newer commit ended do not count. */
  readonly runs: number;
  /** Of these, how many were red. */
  readonly red: number;
  /** Whether the first of them was. */
  readonly isRedAtFirst: boolean;
  readonly batchRuns: number;
  readonly batchRed: number;
  /** All of them together, as somebody waits for them. */
  readonly minutes: number;
  /** From the first push to the end of the first green run of the pull request. */
  readonly toGreen: number | undefined;
}

const minutesIn = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 60_000;

/** What each branch has waited for, in the order in which they came. */
export function waitsOf(
  runs: readonly PullRun[],
  /** When each branch came to GitHub. */
  pushed: ReadonlyMap<string, string>,
): Wait[] {
  const inOrder = [...runs].sort((a, b) => a.started.localeCompare(b.started));
  const byBranch = new Map<string, PullRun[]>();
  for (const run of inOrder) {
    const known = byBranch.get(run.branch);
    if (known === undefined) byBranch.set(run.branch, [run]);
    else known.push(run);
  }
  return [...byBranch].map(([branch, all]) => {
    const ended = all.filter(({ conclusion }) => conclusion !== null && conclusion !== 'cancelled');
    const isRed = ({ conclusion }: PullRun) => conclusion !== 'success';
    const ci = ended.filter(({ workflow }) => workflow === 'ci');
    const batch = ended.filter(({ workflow }) => workflow === 'batch');
    const green = ci.find((run) => !isRed(run));
    const first = pushed.get(branch) ?? all[0]?.started;
    return {
      branch,
      runs: ci.length,
      red: ci.filter(isRed).length,
      isRedAtFirst: ci[0] !== undefined && isRed(ci[0]),
      batchRuns: batch.length,
      batchRed: batch.filter(isRed).length,
      minutes: ended.reduce((sum, run) => sum + minutesIn(run.started, run.ended), 0),
      toGreen:
        green === undefined || first === undefined ? undefined : minutesIn(first, green.ended),
    };
  });
}

const whole = (minutes: number) => String(Math.round(minutes));

export function tableOfWaits(waits: readonly Wait[]): string {
  const rows = waits.map((one) =>
    [
      one.branch,
      whole(one.runs),
      `${whole(one.red)}${one.isRedAtFirst ? ', the first' : ''}`,
      one.batchRuns === 0 ? '' : `${whole(one.batchRuns)}, ${whole(one.batchRed)} red`,
      whole(one.minutes),
      one.toGreen === undefined ? 'not green' : whole(one.toGreen),
    ].join(' | '),
  );
  const sum = (of: (one: Wait) => number) => whole(waits.reduce((all, one) => all + of(one), 0));
  const firsts = waits.filter(({ isRedAtFirst }) => isRedAtFirst).length;
  return [
    '| Branch | Runs of its pull request | Red | On Linux before it | Minutes | From the first push to green, minutes |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows.map((row) => `| ${row} |`),
    `| All | ${sum(({ runs }) => runs)} | ${sum(({ red }) => red)}, in ${whole(firsts)} the first | ${sum(({ batchRuns }) => batchRuns)} | ${sum(({ minutes }) => minutes)} | |`,
  ].join('\n');
}
