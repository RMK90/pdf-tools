/** The desktop budgets of SPECS.md 5.3. Mobile budgets wait for the test on real phones. */
export const budgets = {
  /** Peak WebAssembly memory of the engine, in MB, for a job of 200 MB. */
  engineMemoryFor200MB: 1200,
  /** Longest time, in ms, in which the page does not react. */
  mainThreadStall: 100,
  /** From choosing a file of 2,000 pages until the pages in view show their pictures, in ms. */
  firstThumbnails2000: 1000,
  /** Share of frames over 50 ms while scrolling the pages. */
  slowFrameShare: 0.05,
} as const;

export interface Measured {
  readonly what: string;
  /** Not measured in this browser, when undefined. */
  readonly value: number | undefined;
  readonly budget: number;
}

/** What went over its budget, one line each. */
export function overBudget(measured: readonly Measured[]): string[] {
  return measured
    .filter(({ value, budget }) => value !== undefined && value > budget)
    .map(
      ({ what, value, budget }) =>
        `${what}: ${String(value)} is over the budget of ${String(budget)}`,
    );
}

/** Prints what went over and makes the command fail, so that a benchmark enforces its budgets. */
export function enforce(measured: readonly Measured[]): void {
  const over = overBudget(measured);
  if (over.length === 0) {
    console.log(`All ${String(measured.length)} measurements are within the budgets of SPECS 5.3.`);
    return;
  }
  console.error(['Over budget (SPECS 5.3):', ...over.map((line) => `- ${line}`)].join('\n'));
  process.exitCode = 1;
}
