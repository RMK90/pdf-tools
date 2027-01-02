/** The desktop budgets of SPECS.md 5.3. */
export const budgets = {
  /** Peak WebAssembly memory of the engine, in MB, for a job of 200 MB. */
  engineMemoryFor200MB: 1200,
  /** Longest time, in ms, in which the page does not react. */
  mainThreadStall: 100,
  /** From choosing a file of 2,000 pages until the pages in view show their pictures, in ms. */
  firstThumbnails2000: 1000,
  /** Splitting 2,000 pages into 2,000 files, in ms. */
  splitInto2000: 15_000,
  /** Share of frames over 50 ms while scrolling the pages. */
  slowFrameShare: 0.05,
} as const;

/**
 * The budgets of SPECS.md 5.3 for phones, in ms: on slow 4G, with everything 4 times slower, as
 * "pnpm bench:mobile" emulates it. Provisional until the owner's numbers from real phones.
 */
export const mobileBudgets = {
  /** From asking for the page until the tool can take a file, with nothing cached. */
  toolReady: 2800,
  /** From choosing a file at once until it is open, with nothing cached. */
  engineReadyCold: 35_000,
  /** The same, with the engine in the browser's cache. */
  engineReadyWarm: 330,
  /** From choosing a file of 200 pages until the pages in view show their pictures. */
  firstThumbnails200: 820,
  /** Longest time in which the tool does not react. */
  mainThreadStall: 115,
  /** Largest Contentful Paint of the home page and a tool page on a first visit. */
  largestPaint: 2000,
} as const;

export interface Measured {
  readonly what: string;
  /** Not measured in this browser, when undefined. */
  readonly value: number | undefined;
  /**
   * What a slower computer is judged by, where the value is no time. Its budget is the same: a share of slow
   * frames does not grow by the factor, but the time does from which a frame is a slow one.
   */
  readonly whenSlower?: number | undefined;
  readonly budget: number;
}

/** In ms. A frame that takes longer is a slow one (SPECS.md 5.3). */
const SLOW_FRAME = 50;

/** Which of these times between two frames, as a share, are slow, on a computer that may take longer by a factor. */
export const slowShare = (gaps: readonly number[], slower = 1): number =>
  gaps.filter((gap) => gap > SLOW_FRAME * slower).length / gaps.length;

/**
 * The most that was measured twice. A computer now and then stands still by itself, on GitHub for a quarter
 * of a second, and that does not come back in the same step of another run. A fault of ours does.
 */
export const whatComesBack = (values: readonly number[]): number | undefined =>
  values.toSorted((a, b) => b - a)[Math.min(1, values.length - 1)];

/**
 * Measures a step once. Where it is over a budget it is measured again, and a third time if the second run was
 * not over: then what came back counts. So a run with nothing wrong takes no longer than it has to.
 */
export async function untilDecided<Run>(
  measure: (run: number) => Promise<Run>,
  judge: (run: Run) => readonly Measured[],
  slower = slowerFactor(),
): Promise<{ readonly runs: readonly Run[]; readonly measured: readonly Measured[] }> {
  const first = await measure(0);
  const runs = [first];
  const over = (run: Run) => overBudget(judge(run), slower);
  const came = over(first);
  if (came.length > 0) {
    console.log(`Measured again, to see whether it comes back:\n${came.join('\n')}`);
    const second = await measure(1);
    runs.push(second);
    if (over(second).length === 0) runs.push(await measure(2));
  }
  const all = runs.map(judge);
  const measured = judge(first).map((one, at): Measured => {
    const of = (value: (measured: Measured) => number | undefined) =>
      whatComesBack(all.flatMap((own) => (own[at] && value(own[at])) ?? []));
    const whenSlower = of((own) => own.whenSlower);
    return {
      ...one,
      value: of(({ value }) => value),
      ...(whenSlower === undefined ? {} : { whenSlower }),
    };
  });
  return { runs, measured };
}

/**
 * A page is merged only with a tenth of room under its budget (S48). The home page passed with 2,004 and 2,044 ms against
 * 2,000 on computers of GitHub that are not alike, and would have turned any next pull request red.
 */
export const withRoom = (measured: readonly Measured[]): Measured[] =>
  measured.map((one) => ({ ...one, budget: one.budget * 0.9 }));

/**
 * Pages that are over that line already. Empty but for a fault that somebody is mending: the new home page waits on
 * staging, and the change that makes it quick takes it out of here (S48).
 */
export const withoutRoomYet: readonly string[] = ['home'];

/** The run in the middle, when sorted by a value. */
export function medianBy<Run>(runs: readonly Run[], value: (run: Run) => number): Run {
  const middle = runs.toSorted((a, b) => value(a) - value(b))[Math.floor(runs.length / 2)];
  if (middle === undefined) throw new Error('Nothing was measured');
  return middle;
}

/**
 * What went over its budget, one line each. A slower computer may take longer by a factor. Memory does
 * not depend on the computer, so its budget holds everywhere.
 */
export function overBudget(measured: readonly Measured[], slower = 1): string[] {
  return measured.flatMap(({ what, value: own, whenSlower, budget }) => {
    const isOther = slower > 1 && whenSlower !== undefined;
    const value = isOther ? whenSlower : own;
    const factor = isOther || /memory/i.test(what) ? 1 : slower;
    if (value === undefined || value <= budget * factor) return [];
    const limit = factor === 1 ? 'the budget' : `${String(factor)} times the budget`;
    return [`${what}: ${String(value)} is over ${limit} of ${String(budget)}`];
  });
}

/** What a run says when nothing went over. Small files alone, as in CI, have no budget to compare with. */
export function withinBudget(measured: readonly Measured[]): string {
  const count = measured.filter(({ value }) => value !== undefined).length;
  return count === 0
    ? 'Nothing was compared with a budget of SPECS 5.3. This run only shows that it works.'
    : `All ${String(count)} measurements are within the budgets of SPECS 5.3.`;
}

/** How much longer this computer may take, by BENCH_SLOWER. */
export function slowerFactor(): number {
  const slower = Number(process.env.BENCH_SLOWER ?? 1);
  if (!(slower >= 1)) throw new Error('BENCH_SLOWER has to be a number of at least 1');
  return slower;
}

/**
 * Prints what went over and makes the command fail, so that a benchmark enforces its budgets. The weekly
 * run sets BENCH_SLOWER, since the computers of GitHub are two to three times slower and uneven
 * (docs/TESTING.md). There, what is only over the budget itself becomes a warning.
 */
export function enforce(measured: readonly Measured[]): void {
  const slower = slowerFactor();
  const over = overBudget(measured, slower);
  const slow = overBudget(measured);
  if (slower > 1) for (const line of slow) console.log(`::warning::${line}`);
  if (slow.length === 0) console.log(withinBudget(measured));
  if (over.length === 0) return;
  console.error(['Over budget (SPECS 5.3):', ...over.map((line) => `- ${line}`)].join('\n'));
  process.exitCode = 1;
}
