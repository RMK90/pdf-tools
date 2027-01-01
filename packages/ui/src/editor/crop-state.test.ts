import { describe, expect, test } from 'vitest';
import type { PageItem } from '../pages.ts';
import {
  cropSeen,
  cropsInput,
  cropTo,
  noCrops,
  settleCrops,
  undoCrops,
  WHOLE,
} from './crop-state.ts';

const upright: PageItem = { page: 0, rotation: 0 };
const turned: PageItem = { page: 1, rotation: 90 };
/** The upper left quarter and a bit. */
const box = { x: 0, y: 0, width: 0.5, height: 0.25 };

describe('cropped pages', () => {
  test('a box is the same share of every page as it is seen, however that page is turned', () => {
    const state = cropTo(noCrops, [upright, turned], box);
    expect(cropSeen(state, 0, 0)).toEqual(box);
    expect(cropSeen(state, 1, 90)).toEqual(box);
    // Turned clockwise, the lower left corner of the file is what is seen at the upper left.
    expect(cropSeen(state, 1, 0)).toEqual({ x: 0, y: 0.5, width: 0.25, height: 0.5 });
  });

  test('it turns with its page', () => {
    const state = cropTo(noCrops, [upright], box);
    expect(cropSeen(state, 0, 180)).toEqual({ x: 0.5, y: 0.75, width: 0.5, height: 0.25 });
  });

  test('one pull is one step, and the next one another', () => {
    const wider = { ...box, width: 0.6 };
    let state = cropTo(noCrops, [upright], box, 'pull');
    state = cropTo(state, [upright], wider, 'pull');
    expect(state.past).toHaveLength(1);
    state = cropTo(settleCrops(state), [upright], box, 'pull');
    expect(state.past).toHaveLength(2);
    state = undoCrops(state, 'undo');
    expect(cropSeen(state, 0, 0)).toEqual(wider);
    state = undoCrops(state, 'undo');
    expect(cropSeen(state, 0, 0)).toBeUndefined();
    state = undoCrops(undoCrops(state, 'redo'), 'redo');
    expect(cropSeen(state, 0, 0)).toEqual(box);
  });

  test('one box on many pages is one step', () => {
    const state = cropTo({ ...noCrops, page: 1 }, [upright, turned], box);
    const before = undoCrops({ ...state, page: 0 }, 'undo');
    expect(before.crops.size).toBe(0);
    expect(before.page).toBe(1);
  });

  test('all of a page is no crop, and nothing to save', () => {
    const state = cropTo(cropTo(noCrops, [upright], box), [upright], WHOLE);
    expect(state.crops.size).toBe(0);
    expect(cropsInput(state)).toEqual({});
    expect(cropTo(noCrops, [upright], WHOLE)).toBe(noCrops);
  });
});
