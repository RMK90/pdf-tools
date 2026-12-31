/**
 * The only limits in time that unit tests have (docs/TESTING.md). They end a test that hangs, and say nothing about
 * speed: that is measured by the benchmarks, alone on the computer. Far from what any test takes.
 */
export const HANGS = 10 * 60_000;
/** For something that a test waits for. Shorter, so that the test can still say what did not come. */
export const NEVER_COMES = 2 * 60_000;
