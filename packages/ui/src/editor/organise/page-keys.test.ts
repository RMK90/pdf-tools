import { expect, test } from 'vitest';
import type { PageItem } from '../../pages.ts';
import { gapBeside, pageKeyOf } from './page-keys.ts';

const key = (name: string, held: Partial<KeyboardEvent> = {}) => ({
  ...{ key: name, code: '', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false },
  ...held,
});
const ltr = { columns: 4, isRtl: false };
const items: readonly PageItem[] = [7, 1, 2, 3, 4, 5].map((page) => ({ page, rotation: 0 }));

test('the keys do what the buttons do', () => {
  expect(pageKeyOf(key('r'), ltr)).toEqual({ act: 'rotate' });
  expect(pageKeyOf(key('R', { shiftKey: true }), ltr)).toEqual({ act: 'rotate-left' });
  expect(pageKeyOf(key('d', { ctrlKey: true }), ltr)).toEqual({ act: 'duplicate' });
  expect(pageKeyOf(key('a', { metaKey: true }), ltr)).toEqual({ act: 'all' });
  expect(pageKeyOf(key('Delete'), ltr)).toEqual({ act: 'delete' });
  expect(pageKeyOf(key('Escape'), ltr)).toEqual({ act: 'none' });
  // Of the browser, and of the grid itself.
  for (const other of [key('r', { ctrlKey: true }), key('d'), key('a'), key('ArrowUp')])
    expect(pageKeyOf(other, ltr)).toBeUndefined();
});

test('Alt with an arrow moves, along the line of text and from row to row', () => {
  const alt = { altKey: true };
  expect(pageKeyOf(key('ArrowRight', alt), ltr)).toEqual({ act: 'move', by: 1 });
  expect(pageKeyOf(key('ArrowRight', alt), { ...ltr, isRtl: true })).toEqual({
    ...{ act: 'move', by: -1 },
  });
  expect(pageKeyOf(key('ArrowDown', alt), ltr)).toEqual({ act: 'move', by: 4 });
});

test('pages move as one group, past one other page for each step', () => {
  expect(gapBeside(items, [1, 3], 1)).toBe(5);
  expect(gapBeside(items, [1, 3], -1)).toBe(0);
  expect(gapBeside(items, [7], -1)).toBe(0);
  expect(gapBeside(items, [5], 1)).toBe(6);
  expect(gapBeside(items, [7], 4)).toBe(5);
});
