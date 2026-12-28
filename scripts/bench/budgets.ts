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
  readonly budget: number;
}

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
  return measured.flatMap(({ what, value, budget }) => {
    const factor = /memory/i.test(what) ? 1 : slower;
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

/**
 * Prints what went over and makes the command fail, so that a benchmark enforces its budgets. The weekly
 * run sets BENCH_SLOWER, since the computers of GitHub are two to three times slower and uneven
 * (docs/TESTING.md). There, what is only over the budget itself becomes a warning.
 */
export function enforce(measured: readonly Measured[]): void {
  const slower = Number(process.env.BENCH_SLOWER ?? 1);
  if (!(slower >= 1)) throw new Error('BENCH_SLOWER has to be a number of at least 1');
  const over = overBudget(measured, slower);
  const slow = overBudget(measured);
  if (slower > 1) for (const line of slow) console.log(`::warning::${line}`);
  if (slow.length === 0) console.log(withinBudget(measured));
  if (over.length === 0) return;
  console.error(['Over budget (SPECS 5.3):', ...over.map((line) => `- ${line}`)].join('\n'));
  process.exitCode = 1;
}
