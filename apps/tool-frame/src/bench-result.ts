/** What a benchmark run reports. Built only by "pnpm bench", it never ships. */
export interface BenchResult {
  /** Milliseconds per step. A step that failed, and those after it, are missing. */
  readonly times: Readonly<Record<string, number>>;
  /** Engine memory after each step, in bytes. */
  readonly memory: Readonly<Record<string, number>>;
  readonly outputPages?: number;
  readonly error?: string;
}

/** What a run of the compression benchmark reports. */
export interface CompressBenchResult {
  /** Milliseconds: compressing with the balanced preset, and to the target size (0 without one). */
  readonly compress: number;
  readonly toSize: number;
  /** Engine memory at the end, in bytes. WebAssembly memory never shrinks, so this is its peak. */
  readonly memory: number;
  /** Versions made while searching for the target size. */
  readonly passes: number;
  readonly reached: boolean;
  /** The longest time, in milliseconds, in which the page could not react. */
  readonly stall: number;
  readonly error?: string;
}
