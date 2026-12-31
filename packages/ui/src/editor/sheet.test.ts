import { describe, expect, test } from 'vitest';
import {
  GAP,
  layPages,
  mostSeen,
  pictureSize,
  rangeIn,
  spotAt,
  topOf,
  type SeenPage,
} from './sheet.ts';

const A4 = { width: 595, height: 842 };
const WIDE = { width: 842, height: 595 };
const room = { width: 1000, height: 600 };
const pagesOf = (...shapes: readonly { width: number; height: number }[]): SeenPage[] =>
  shapes.map((shape, page) => ({ page, ...shape }));
const at = (fit: 'reading' | 'width' | 'page', zoom = 1) => ({ fit, zoom });

describe('the pages one under the other', () => {
  test('each follows the one before, with the same room between them, whatever their sizes', () => {
    const { places, height } = layPages(pagesOf(A4, WIDE, A4), room, at('width'));
    expect(places.map(({ width }) => width)).toEqual([1000, 1000, 1000]);
    for (const [index, place] of places.entries()) {
      const before = places[index - 1];
      const expected = before === undefined ? 0 : before.top + before.height + GAP;
      expect(place.top).toBeCloseTo(expected);
      const shape = [A4, WIDE, A4][index] ?? A4;
      expect(place.width / place.height).toBeCloseTo(shape.width / shape.height);
    }
    const last = places.at(-1);
    expect(height).toBeCloseTo((last?.top ?? 0) + (last?.height ?? 0));
  });

  test('all of a page is in view, or its whole width, or a width that is easy to read', () => {
    const [whole] = layPages(pagesOf(A4), room, at('page')).places;
    expect(whole?.height).toBeCloseTo(600);
    const [width] = layPages(pagesOf(A4), room, at('width')).places;
    expect(width?.width).toBe(1000);
    const [reading] = layPages(pagesOf(A4), room, at('reading')).places;
    expect(reading?.width).toBe(832);
    // Never wider than there is room, nor smaller than when all of it is in view.
    expect(layPages(pagesOf(A4), { width: 350, height: 600 }, at('reading')).places[0]?.width).toBe(
      350,
    );
    const tall = layPages(pagesOf(A4), { width: 2000, height: 1500 }, at('reading')).places[0];
    expect(tall?.height).toBeCloseTo(1500);
  });

  test('larger and smaller changes the pages, and not the room between them', () => {
    const [one, two] = [1, 2].map((zoom) => layPages(pagesOf(A4, A4), room, at('width', zoom)));
    expect(two?.places[0]?.height).toBeCloseTo((one?.places[0]?.height ?? 0) * 2);
    expect(two?.width).toBe(2000);
    expect(two?.places[1]?.top).toBeCloseTo((one?.places[0]?.height ?? 0) * 2 + GAP);
  });

  test('one page that is smaller than the room stands in its middle', () => {
    const { places, height } = layPages(pagesOf(A4), room, at('page', 0.5));
    expect(places[0]?.top).toBeCloseTo(150);
    expect(height).toBe(600);
  });

  test('stays below the height that browsers can scroll, however many pages there are', () => {
    const many = pagesOf(...Array.from({ length: 30_000 }, () => A4));
    const { height, places } = layPages(many, room, at('width', 6));
    expect(height).toBeLessThanOrEqual(15_000_000);
    expect(places).toHaveLength(30_000);
  });
});

describe('what is in view', () => {
  const sheet = layPages(pagesOf(A4, WIDE, A4, A4), room, at('page'));

  test('only the pages that are, and nothing for no page', () => {
    expect(rangeIn(sheet, 0, 600)).toEqual([0, 1]);
    expect(rangeIn(sheet, 300, 600)).toEqual([0, 2]);
    expect(rangeIn(sheet, sheet.height - 10, 600)).toEqual([3, 4]);
    expect(rangeIn(layPages([], room, at('page')), 0, 600)).toEqual([0, 0]);
  });

  test('the page that fills most of the view, and the open one where others fill as much', () => {
    expect(mostSeen(sheet, 100, 600, 0)).toBe(0);
    expect(mostSeen(sheet, 400, 600, 0)).toBe(1);
    const small = layPages(pagesOf(WIDE, WIDE, WIDE), room, at('page', 0.25));
    expect(mostSeen(small, 0, 600, 2)).toBe(2);
    expect(mostSeen(small, 0, 600, 9)).toBe(0);
  });

  test('a place in a page is found again after the sizes and the order have changed', () => {
    const place = sheet.places[2];
    const spot = spotAt(sheet, (place?.top ?? 0) + (place?.height ?? 0) / 4);
    expect(spot).toMatchObject({ page: 2 });
    expect(spot?.share).toBeCloseTo(0.25);
    const [first, second, third, fourth] = pagesOf(A4, WIDE, A4, A4);
    if (!first || !second || !third || !fourth || !spot) throw new Error('Not there');
    const after = layPages([third, first, second, fourth], room, at('width', 2));
    expect(topOf(after, spot)).toBeCloseTo((after.places[0]?.height ?? 0) / 4);
    // It was deleted.
    expect(topOf(layPages([first], room, at('page')), spot)).toBeUndefined();
  });

  test('between two pages, it is the start of the next', () => {
    const [first] = sheet.places;
    expect(spotAt(sheet, (first?.height ?? 0) + GAP / 2)).toEqual({ page: 1, share: 0 });
  });
});

test('the pictures of all pages in view together stay below what one large page took', () => {
  for (const shapes of [[A4], [A4, WIDE], Array.from({ length: 40 }, () => A4)]) {
    const longest = pictureSize(shapes);
    const pixels = shapes.reduce(
      (sum, { width, height }) =>
        sum + (longest * longest * Math.min(width, height)) / Math.max(width, height),
      0,
    );
    expect(pixels).toBeLessThanOrEqual(8_200_000);
    expect(longest).toBeLessThanOrEqual(2400);
  }
  expect(pictureSize([A4, A4])).toBeGreaterThan(2350);
});
