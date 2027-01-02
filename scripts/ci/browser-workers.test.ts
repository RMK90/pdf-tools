import { describe, expect, test } from 'vitest';
import { browserWorkers } from './browser-workers.ts';

const GB = 1_000_000_000;

describe('how many browser tests run at a time', () => {
  test.each([
    ['half of the processors, with memory to spare', 8, 64, 4],
    ['five at most, whatever there is', 24, 64, 5],
    ['as many as the free memory carries', 24, 11.4, 3],
    ['the runners of GitHub', 4, 14.5, 2],
    ['one, however little there is', 24, 1, 1],
    ['one, on a single processor', 1, 64, 1],
  ])('%s', (_name, processors, free, expected) => {
    expect(browserWorkers({ processors, freeBytes: free * GB })).toBe(expected);
  });

  test('E2E_WORKERS decides, when it is a number of workers', () => {
    const computer = { processors: 24, freeBytes: 64 * GB };
    expect(browserWorkers({ ...computer, wanted: '3' })).toBe(3);
    expect(browserWorkers({ ...computer, freeBytes: GB, wanted: '8' })).toBe(8);
    for (const wanted of ['', '0', '-2', '2.5', 'many']) {
      expect(browserWorkers({ ...computer, wanted }), wanted).toBe(5);
    }
  });
});
