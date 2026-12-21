import { expect, test } from 'vitest';
import { percentile, renderReport, summarise, type FileResult } from './report.ts';

const passed = { status: 'passed', ms: 10 } as const;
const results: FileResult[] = [
  {
    id: 'ar-dig-001',
    category: 'ar-digital',
    operations: { open: passed, extractText: { status: 'passed', ms: 30 } },
    memoryBytes: 20_000_000,
    accuracy: { characters: 100, characterErrors: 10, words: 20, wordErrors: 5 },
  },
  {
    id: 'ar-dig-002',
    category: 'ar-digital',
    operations: {
      open: passed,
      extractText: { status: 'failed', ms: 50, code: 'timeout' },
    },
    memoryBytes: 40_000_000,
    accuracy: { characters: 300, characterErrors: 90, words: 60, wordErrors: 25 },
  },
  {
    id: 'edge-001',
    category: 'edge',
    operations: {
      open: { status: 'failed', ms: 1, code: 'encrypted-needs-password' },
      extractText: { status: 'skipped' },
    },
  },
];

test('percentiles are values that were really measured', () => {
  const values = [5, 1, 4, 2, 3];
  expect([50, 95, 100].map((share) => percentile(values, share))).toEqual([3, 5, 5]);
  expect(percentile([], 50)).toBeUndefined();
});

test('pass rates per operation and category leave out what was skipped', () => {
  const { passRates } = summarise(results);
  expect(passRates).toEqual([
    { operation: 'open', category: 'ar-digital', passed: 2, total: 2 },
    { operation: 'open', category: 'edge', passed: 0, total: 1 },
    { operation: 'extractText', category: 'ar-digital', passed: 1, total: 2 },
  ]);
});

test('failures are grouped by operation and code, with the ids', () => {
  expect(summarise(results).failures).toEqual([
    { operation: 'open', code: 'encrypted-needs-password', ids: ['edge-001'] },
    { operation: 'extractText', code: 'timeout', ids: ['ar-dig-002'] },
  ]);
});

test('error rates weigh each file by its length', () => {
  expect(summarise(results).accuracy).toEqual([
    { category: 'ar-digital', files: 2, characterErrorRate: 0.25, wordErrorRate: 0.375 },
  ]);
});

test('time and memory', () => {
  const { times, memory } = summarise(results);
  expect(times).toContainEqual({ operation: 'extractText', p50: 30, p95: 50, max: 50 });
  expect(memory).toEqual({ p50: 20_000_000, p95: 40_000_000, max: 40_000_000 });
});

test('the readable report shows the same numbers', () => {
  const text = renderReport(summarise(results));
  expect(text).toContain('Files checked: 3.');
  expect(text).toContain('| open | 100.0% (2 of 2) | 0.0% (0 of 1) | 66.7% (2 of 3) |');
  expect(text).toContain('| open | encrypted-needs-password | 1 | edge-001 |');
  expect(text).toContain('| ar-digital | 2 | 25.0% | 37.5% |');
});
