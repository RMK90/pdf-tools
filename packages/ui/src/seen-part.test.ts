import { describe, expect, test } from 'vitest';
import { partThatStays } from './seen-part.ts';

const page = { width: 600, height: 800 };
/** The right half of the page, without its upper quarter. */
const SHARES = '0.5 0.25 0.5 0.75';

describe('where new things may go on a cropped page', () => {
  test('what is in view of the part that stays', () => {
    const upper = { x: 0, y: 0, width: 600, height: 400 };
    expect(partThatStays(upper, SHARES, page)).toEqual({ x: 300, y: 200, width: 300, height: 200 });
  });
  test('all of that part when none of it is in view', () => {
    const all = { x: 300, y: 200, width: 300, height: 600 };
    const left = { x: 0, y: 0, width: 200, height: 800 };
    expect(partThatStays(left, SHARES, page)).toEqual(all);
    expect(partThatStays(undefined, SHARES, page)).toEqual(all);
  });
});
