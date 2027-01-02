import { expect, it } from 'vitest';
import { percentOf, zoomFor } from './percent.ts';

it('says the size in percent of the paper', () => {
  expect(percentOf(96 / 72)).toBe(100);
  expect(percentOf(96 / 144)).toBe(50);
});

it('finds the zoom for a size, from any other', () => {
  // Seen at 832 pixels for 595 points, with a zoom of 1.
  const scale = 832 / 595;
  const zoom = zoomFor(200, scale, 1);
  expect(percentOf(scale * zoom)).toBe(200);
  expect(zoomFor(100, scale * zoom, zoom)).toBeCloseTo(zoom / 2);
});

it('stays within what can be drawn, and does nothing before the page is there', () => {
  expect(zoomFor(4000, 1, 1)).toBe(6);
  expect(zoomFor(100, 0, 1.5)).toBe(1.5);
});
