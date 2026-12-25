import { expect, test } from 'vitest';
import type { DocumentId, RemoteEngine } from '@pdf-tools/pdf-core';
import { initialPages, noCrop } from '@pdf-tools/ui';
import { planCrops, withSpace } from './cropping.ts';

const page = { width: 400, height: 600 };
const MM = 72 / 25.4;

test('space is added around content, but never beyond the page', () => {
  const [x = 0, y = 0, width = 0, height = 0] = withSpace([100, 5, 50, 50], page, 10) ?? [];
  expect(x).toBeCloseTo(100 - 10 * MM);
  expect(y).toBe(0);
  expect(width).toBeCloseTo(50 + 20 * MM);
  expect(height).toBeCloseTo(55 + 10 * MM);
  expect(withSpace([0, 0, 400, 600], page, 50)).toEqual([0, 0, 400, 600]);
  expect(withSpace(undefined, page, 10)).toBeUndefined();
});

test('trimming says which pages were empty', async () => {
  const found = [[100, 100, 50, 50], undefined] as const;
  const engine = { contentBoxes: () => Promise.resolve(found) } as unknown as RemoteEngine;
  const pages = initialPages([page, page]);
  const task = { options: { space: 0 }, input: { cropping: { ...noCrop, how: 'trim' as const } } };
  const { crops, report } = await planCrops(engine, 1 as DocumentId, task, pages);
  expect(crops).toEqual([{ page: 0, box: [100, 100, 50, 50] }]);
  expect(report).toEqual({ type: 'crop', cropped: [0], nothingLeft: [], empty: [1] });
});
