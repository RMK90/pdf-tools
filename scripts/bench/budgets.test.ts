import { expect, test } from 'vitest';
import { budgets, medianBy, mobileBudgets, overBudget, withinBudget } from './budgets.ts';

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
