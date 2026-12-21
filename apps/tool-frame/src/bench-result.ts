/** What a benchmark run reports. Built only by "pnpm bench", it never ships. */
export interface BenchResult {
  /** Milliseconds per step. A step that failed, and those after it, are missing. */
  readonly times: Readonly<Record<string, number>>;
  /** Engine memory after each step, in bytes. */
  readonly memory: Readonly<Record<string, number>>;
  readonly outputPages?: number;
  readonly error?: string;
}
