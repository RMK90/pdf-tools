import { expect, test } from 'vitest';
import {
  budgets,
  medianBy,
  mobileBudgets,
  overBudget,
  slowShare,
  untilDecided,
  whatComesBack,
  withinBudget,
  withRoom,
  type Measured,
} from './budgets.ts';

test('the budgets of SPECS 5.3, for desktop', () => {
  expect(budgets).toEqual({
    engineMemoryFor200MB: 1200,
    mainThreadStall: 100,
    firstThumbnails2000: 1000,
    splitInto2000: 15_000,
    slowFrameShare: 0.05,
  });
});

test('the budgets of SPECS 5.3, for phones, under the 4x profile', () => {
  expect(mobileBudgets).toEqual({
    toolReady: 2800,
    engineReadyCold: 35_000,
    engineReadyWarm: 330,
    firstThumbnails200: 820,
    mainThreadStall: 115,
    largestPaint: 2000,
  });
});

test('names each measurement that is over its budget, and passes one that is equal', () => {
  const found = overBudget([
    { what: 'Chromium stall', value: 120, budget: budgets.mainThreadStall },
    { what: 'Firefox stall', value: 100, budget: budgets.mainThreadStall },
    { what: 'WebKit memory', value: undefined, budget: 1 },
  ]);
  expect(found).toEqual(['Chromium stall: 120 is over the budget of 100']);
});

test('a page is merged only with a tenth of room under its budget', () => {
  const page = (what: string, value: number) => ({
    what,
    value,
    budget: mobileBudgets.largestPaint,
  });
  expect(overBudget(withRoom([page('merge, ar', 1800), page('merge, en', 1801)]))).toEqual([
    'merge, en: 1801 is over the budget of 1800',
  ]);
});

test('the median is the middle of the runs, whatever their order', () => {
  expect(medianBy([5, 1, 9, 2, 3], (value) => value)).toBe(3);
  expect(() => medianBy([], (value: number) => value)).toThrow();
});

test('a slower computer may take longer by a factor, but never use more memory', () => {
  const measured = [
    { what: 'WebKit, longest stall (ms)', value: 390, budget: budgets.mainThreadStall },
    { what: 'WebKit, opening (ms)', value: 410, budget: budgets.mainThreadStall },
    { what: 'compress, 200 MB, engine memory (MB)', value: 1201, budget: 1200 },
  ];
  expect(overBudget(measured, 4)).toEqual([
    'WebKit, opening (ms): 410 is over 4 times the budget of 100',
    'compress, 200 MB, engine memory (MB): 1201 is over the budget of 1200',
  ]);
  expect(overBudget(measured)).toHaveLength(3);
});

test('a run that compared nothing says so, and not that all is within the budgets', () => {
  const memory = { what: 'memory (MB)', value: 900, budget: 1200 };
  const unknown = { ...memory, value: undefined };
  expect(withinBudget([memory, unknown])).toMatch(/^All 1 measurement/);
  for (const none of [[], [unknown]]) expect(withinBudget(none)).toMatch(/^Nothing was compared/);
});

test('on a slower computer a frame may take longer by the factor, and as few may be slow as anywhere', () => {
  // WebKit in the weekly run of 28 December 2026: 34 of 73 frames took a little over 50 ms.
  const uneven = [...Array<number>(39).fill(45), ...Array<number>(33).fill(60), 170];
  expect(slowShare(uneven)).toBeCloseTo(34 / 73);
  expect(slowShare(uneven, 4)).toBe(0);
  const share = (gaps: readonly number[]): Measured => ({
    what: 'WebKit, share of slow frames',
    value: slowShare(gaps),
    whenSlower: slowShare(gaps, 4),
    budget: budgets.slowFrameShare,
  });
  expect(overBudget([share(uneven)], 4)).toEqual([]);
  expect(overBudget([share(uneven)])).toHaveLength(1);
  // Frames that really stand still are found on every computer, and six in a hundred are too many.
  const stands = [...Array<number>(94).fill(45), ...Array<number>(6).fill(230)];
  expect(overBudget([share(stands)], 4)).toEqual([
    'WebKit, share of slow frames: 0.06 is over the budget of 0.05',
  ]);
});

test('what comes back in a second run counts, and what came once does not', () => {
  expect(whatComesBack([321, 82])).toBe(82);
  expect(whatComesBack([321, 82, 340])).toBe(321);
  expect(whatComesBack([90])).toBe(90);
  expect(whatComesBack([])).toBeUndefined();
});

test('only a step over its budget is measured again, and a third run decides where two disagree', async () => {
  const judged = async (stalls: readonly number[], slower = 1) => {
    const { runs, measured } = await untilDecided(
      (run) => Promise.resolve(stalls[run] ?? 0),
      (stall) => [{ what: 'stall (ms)', value: stall, budget: 100 }],
      slower,
    );
    return { runs: runs.length, over: overBudget(measured, slower) };
  };
  expect(await judged([90, 110])).toEqual({ runs: 1, over: [] });
  expect(await judged([321, 82, 80])).toEqual({ runs: 3, over: [] });
  const over = (stall: number) => [`stall (ms): ${String(stall)} is over the budget of 100`];
  expect(await judged([110, 107])).toEqual({ runs: 2, over: over(107) });
  expect(await judged([321, 82, 310])).toEqual({ runs: 3, over: over(310) });
  // Four times the budget is what a slower computer is held to, so nothing is left to decide.
  expect(await judged([321, 82], 4)).toEqual({ runs: 1, over: [] });
});

test('what a slower computer is judged by has to come back too', async () => {
  const shares = [0.2, 0.01, 0.02];
  const { runs, measured } = await untilDecided(
    (run) => Promise.resolve(shares[run] ?? 0),
    (share) => [{ what: 'slow frames', value: 0.5, whenSlower: share, budget: 0.05 }],
    4,
  );
  expect(runs).toHaveLength(3);
  expect(measured).toEqual([{ what: 'slow frames', value: 0.5, whenSlower: 0.02, budget: 0.05 }]);
});
