import { expect, test } from 'vitest';
import { pageSuffix, partSuffix } from './split-plan.ts';

test('parts are numbered from 1, with as many digits as the last one needs', () => {
  expect(partSuffix(0, 3)).toBe('-part-1.pdf');
  expect(partSuffix(8, 10)).toBe('-part-09.pdf');
  expect(partSuffix(9, 10)).toBe('-part-10.pdf');
  expect(partSuffix(41, 2000)).toBe('-part-0042.pdf');
});

test('files of pages that follow on are named by their first and last page', () => {
  expect(pageSuffix([4])).toBe('-page-5.pdf');
  expect(pageSuffix([0, 1, 2])).toBe('-pages-1-3.pdf');
});
