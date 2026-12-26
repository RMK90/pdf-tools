import { expect, test } from 'vitest';
import { pixelsOf } from './sample-page.tsx';

test('the pixels of a page follow from its size and the resolution', () => {
  expect(pixelsOf({ width: 612, height: 792 }, 72)).toEqual({ width: 612, height: 792 });
  expect(pixelsOf({ width: 612, height: 792 }, 150)).toEqual({ width: 1275, height: 1650 });
  // A4 has no whole number of them.
  expect(pixelsOf({ width: 595.28, height: 841.89 }, 300)).toEqual({ width: 2481, height: 3508 });
});
