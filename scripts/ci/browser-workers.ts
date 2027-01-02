const GB = 1_000_000_000;
/** For everything else on the computer, and for the servers and builds of the tests. */
const KEPT_FREE = 4 * GB;
/**
 * A worker is a browser with its pages and a process of Node. Six of them took up to 6.2 GB
 * together (S15, Windows), and the tests with large files take more than most.
 */
const PER_WORKER = 2 * GB;
/** With eight the owner's computer ran low on memory in the middle of a full check, though enough was free at its start (S47). */
const MOST = 5;

interface Computer {
  readonly processors: number;
  readonly freeBytes: number;
  /** The value of E2E_WORKERS, which decides if it is a whole number above 0. */
  readonly wanted?: string | undefined;
}

/**
 * How many browser tests run at a time: half of the processors, five at most, and fewer when the free memory does
 * not carry that many. A computer that runs out of memory fails tests that are right.
 */
export function browserWorkers({ processors, freeBytes, wanted }: Computer): number {
  const chosen = Number(wanted);
  if (Number.isInteger(chosen) && chosen > 0) return chosen;
  const byMemory = Math.floor((freeBytes - KEPT_FREE) / PER_WORKER);
  return Math.max(1, Math.min(Math.floor(processors / 2), byMemory, MOST));
}
