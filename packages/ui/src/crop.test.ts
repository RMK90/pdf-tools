import { describe, expect, test } from 'vitest';
import {
  boxToMargins,
  cropPlan,
  cropProblem,
  marginBox,
  noCrop,
  setCropBox,
  setCropScope,
  shareOf,
  shownShare,
  useCropOnAll,
} from './crop.ts';

const MM = 72 / 25.4;
const page = { width: 400, height: 600 };
const wide = { width: 600, height: 400 };
const none = { top: 0, right: 0, bottom: 0, left: 0 };
const part = { x: 0.25, y: 0.5, width: 0.5, height: 0.25 };
const other = { x: 0, y: 0, width: 0.5, height: 0.5 };

describe('margins', () => {
  test('are taken off each side', () => {
    const box = marginBox(page, { top: 10, right: 20, bottom: 30, left: 40 });
    for (const [at, value] of [40 * MM, 10 * MM, 400 - 60 * MM, 600 - 40 * MM].entries()) {
      expect(box?.[at]).toBeCloseTo(value, 5);
    }
  });
  test('that leave nothing give no box', () => {
    expect(marginBox(page, { ...none, left: 100, right: 100 })).toBeUndefined();
  });
  test('come from a drawn box, and give it again', () => {
    const margins = boxToMargins({ x: 50, y: 60, width: 200, height: 300 }, page);
    const box = marginBox(page, margins);
    // Rounded to a tenth of a millimetre, for the fields.
    for (const [at, value] of [50, 60, 200, 300].entries()) {
      expect(Math.abs((box?.[at] ?? 0) - value)).toBeLessThan(0.4);
    }
    expect(margins.top * 10).toBeCloseTo(Math.round(margins.top * 10), 6);
  });
});

describe('a drawn box', () => {
  test('is a share of each page, so that it fits any size', () => {
    const state = setCropBox(noCrop, 0, shareOf({ x: 100, y: 300, width: 200, height: 150 }, page));
    expect(state.shared).toEqual(part);
    expect(cropPlan(state, none, [page, wide], [0, 1])).toEqual({
      crops: [
        { page: 0, box: [100, 300, 200, 150] },
        { page: 1, box: [150, 200, 300, 100] },
      ],
      nothingLeft: [],
    });
  });

  test('can belong to one page, and leaves the others alone', () => {
    const shared = setCropBox(noCrop, 0, part);
    const own = setCropScope(shared, 1, 'one');
    expect(shownShare(own, 1)).toEqual(part);
    const changed = setCropBox(own, 1, other);
    expect(shownShare(changed, 0)).toEqual(part);
    expect(shownShare(changed, 1)).toEqual(other);
    expect(shownShare(setCropScope(changed, 1, 'all'), 1)).toEqual(part);
  });

  test('of one page can be used on all pages', () => {
    const own = setCropBox(setCropScope(setCropBox(noCrop, 0, part), 1, 'one'), 1, other);
    const all = useCropOnAll(own, 1);
    expect([0, 1, 2].map((at) => shownShare(all, at))).toEqual([other, other, other]);
    expect(all.own.size).toBe(0);
  });

  test('only on one page leaves the rest as it is', () => {
    const state = setCropBox(setCropScope(noCrop, 1, 'one'), 1, part);
    expect(cropPlan(state, none, [page, wide], [0, 1]).crops.map((one) => one.page)).toEqual([1]);
  });

  test('over the whole page crops nothing', () => {
    const state = setCropBox(noCrop, 0, { x: 0, y: 0, width: 1, height: 1 });
    expect(cropPlan(state, none, [page], [0]).crops).toEqual([]);
  });
});

describe('what is missing', () => {
  const shapes = [page, { width: 60, height: 60 }];
  const margins = (left: number) => ({ ...none, left });
  const exact = { ...noCrop, how: 'margins' } as const;
  test('a box', () => {
    expect(cropProblem(noCrop, none, shapes, [0, 1])).toBe('crop.needsSome');
    expect(cropProblem(setCropBox(noCrop, 0, part), none, shapes, [0, 1])).toBeUndefined();
    const elsewhere = setCropBox(setCropScope(noCrop, 1, 'one'), 1, part);
    expect(cropProblem(elsewhere, none, shapes, [0])).toBe('crop.needsSome');
  });
  test('a margin', () => {
    expect(cropProblem(exact, margins(0), shapes, [0, 1])).toBe('crop.needsSome');
    expect(cropProblem(exact, margins(5), shapes, [0, 1])).toBeUndefined();
  });
  test('something left of any page. One with nothing left is named, and the rest is cropped', () => {
    expect(cropProblem(exact, margins(50), shapes, [0, 1])).toBeUndefined();
    const { crops, nothingLeft } = cropPlan(exact, margins(50), shapes, [0, 1]);
    expect([crops.map((one) => one.page), nothingLeft]).toEqual([[0], [1]]);
    expect(cropProblem(exact, margins(50), shapes, [1])).toBe('crop.nothingLeft');
  });
  test('nothing, when the content decides', () => {
    expect(cropProblem({ ...noCrop, how: 'trim' }, none, shapes, [0])).toBeUndefined();
  });
});
