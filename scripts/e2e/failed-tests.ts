/**
 * What happens to a failed browser test, in every run (docs/TESTING.md, "An unsteady test"). It runs again
 * once, when all others are done and nothing runs beside it. If it passes then, the run passes, and
 * scripts/e2e/reporter.ts writes its name down. If it fails again it is a fault. With ten faults the change is
 * broken: the others have failed too, and are not tried again.
 */
export const FAILED_TESTS = { retries: 1, retryStrategy: 'isolated', maxFailures: 10 } as const;
