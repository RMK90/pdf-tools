import { describe, expect, test } from 'vitest';
import { inDigits } from '@pdf-tools/ui';
import { headerFooterPlan, pageNumberPlan, watermarkPlaces } from './stamp-plan.ts';

const page = { width: 600, height: 800 };
const pages = [page, page, { width: 800, height: 600 }];
const MM = 72 / 25.4;
const texts = (plan: ReturnType<typeof pageNumberPlan>) =>
  plan.places.map(({ content, page: at }) => {
    const one = plan.contents[content];
    return [at, one?.type === 'text' ? one.text : undefined];
  });

test('Arabic-Indic digits, with everything else left alone', () => {
  expect(inDigits('Page 10 / 29', 'arabic')).toBe('Page ١٠ / ٢٩');
  expect(inDigits('Page 10', 'western')).toBe('Page 10');
});

describe('page numbers', () => {
  const options = {
    position: 'bottom-center',
    format: 'number',
    digits: 'western',
    start: 1,
    firstPage: 1,
    margin: 10,
    size: 11,
    bold: false,
  } as const;

  test('go to every page', () => {
    expect(texts(pageNumberPlan(options, pages))).toEqual([
      [0, '1'],
      [1, '2'],
      [2, '3'],
    ]);
  });
  test('leave the first pages out, and count up to the last number', () => {
    const plan = pageNumberPlan({ ...options, format: 'of', firstPage: 2, start: 5 }, pages);
    expect(texts(plan)).toEqual([
      [1, '5 / 6'],
      [2, '6 / 6'],
    ]);
  });
  test('in words, in both languages', () => {
    const words = (format: 'words-en' | 'words-ar', digits: 'western' | 'arabic') =>
      texts(pageNumberPlan({ ...options, format, digits }, pages))[0]?.[1];
    expect(words('words-en', 'western')).toBe('Page 1 of 3');
    expect(words('words-ar', 'arabic')).toBe('صفحة ١ من ٣');
  });
  test('sit at the margin, by the size of each page', () => {
    const { places } = pageNumberPlan({ ...options, position: 'top-right' }, pages);
    expect(places[0]).toMatchObject({ at: [600 - 10 * MM, 10 * MM], anchor: [1, 0] });
    expect(places[2]).toMatchObject({ at: [800 - 10 * MM, 10 * MM], anchor: [1, 0] });
    const { places: low } = pageNumberPlan(options, pages);
    expect(low[0]).toMatchObject({ at: [300, 800 - 10 * MM], anchor: [0.5, 1] });
  });
  test('are all bold, or none is', () => {
    const bold = (is: boolean) =>
      pageNumberPlan({ ...options, bold: is }, pages).contents.map(
        (one) => one.type === 'text' && one.bold === true,
      );
    expect(bold(true)).toEqual([true, true, true]);
    expect(bold(false)).toEqual([false, false, false]);
  });
  test('beyond the last page there are none', () => {
    expect(pageNumberPlan({ ...options, firstPage: 9 }, pages).places).toEqual([]);
  });
});

describe('header and footer', () => {
  const empty = {
    headerStart: '',
    headerCenter: '',
    headerEnd: '',
    footerStart: '',
    footerCenter: '',
    footerEnd: '',
    direction: 'ltr',
    digits: 'western',
    margin: 10,
    size: 10,
    bold: false,
  } as const;

  test('fill in page, pages and date', () => {
    const options = { ...empty, footerEnd: '{page} of {pages}, {date} {other}' };
    expect(texts(headerFooterPlan(options, pages, '2026-12-23'))[1]).toEqual([
      1,
      '2 of 3, 2026-12-23 {other}',
    ]);
  });
  test('start is on the right in documents from right to left', () => {
    const at = (direction: 'ltr' | 'rtl') =>
      headerFooterPlan({ ...empty, headerStart: 'A', direction }, pages, '').places[0];
    expect(at('ltr')).toMatchObject({ at: [10 * MM, 10 * MM], anchor: [0, 0] });
    expect(at('rtl')).toMatchObject({ at: [600 - 10 * MM, 10 * MM], anchor: [1, 0] });
  });
  test('the same text on every page is written once', () => {
    const plan = headerFooterPlan({ ...empty, headerCenter: 'Draft' }, pages, '');
    expect(plan.contents).toHaveLength(1);
    expect(plan.places).toHaveLength(3);
  });
  test('one switch makes all six places bold', () => {
    const six = {
      headerStart: 'a',
      headerCenter: 'b',
      headerEnd: 'c',
      footerStart: 'd',
      footerCenter: 'e',
      footerEnd: 'f',
    };
    const bold = (is: boolean) =>
      headerFooterPlan({ ...empty, ...six, bold: is }, pages, '').contents.map(
        (one) => one.type === 'text' && one.bold === true,
      );
    expect(bold(true)).toEqual(Array(6).fill(true));
    expect(bold(false)).toEqual(Array(6).fill(false));
  });
  test('empty places, and places with spaces only, get nothing', () => {
    expect(headerFooterPlan({ ...empty, headerEnd: '  ' }, pages, '').places).toEqual([]);
  });
});

describe('a watermark', () => {
  const options = {
    position: 'middle-center',
    rotation: 0,
    opacity: 30,
    size: 50,
    below: false,
  } as const;

  test('has a size by the width of the page, and stays inside its height', () => {
    expect(watermarkPlaces(options, [200, 100], pages, [0, 2])).toEqual([
      expect.objectContaining({ page: 0, at: [300, 400], anchor: [0.5, 0.5], size: [300, 150] }),
      expect.objectContaining({ page: 2, at: [400, 300], anchor: [0.5, 0.5], size: [400, 200] }),
    ]);
    const [tall] = watermarkPlaces({ ...options, size: 100 }, [100, 400], pages, [0]);
    expect(tall?.size?.[1]).toBeLessThanOrEqual(800);
  });
  test('runs from corner to corner', () => {
    const [place] = watermarkPlaces({ ...options, position: 'diagonal' }, [200, 20], pages, [0]);
    expect(place?.rotation).toBeCloseTo((-Math.atan2(800, 600) * 180) / Math.PI, 5);
    expect(place).toMatchObject({ at: [300, 400], opacity: 0.3, below: false });
  });
  test('turned in a corner, it still lies on the page', () => {
    for (const position of ['top-left', 'bottom-right'] as const) {
      const [place] = watermarkPlaces(
        { ...options, position, rotation: 90 },
        [200, 50],
        pages,
        [0],
      );
      const [width, height] = place?.size ?? [0, 0];
      const [x, y] = place?.at ?? [0, 0];
      // A quarter turn around the middle swaps the sides.
      expect(place?.anchor).toEqual([0.5, 0.5]);
      expect(x - height / 2).toBeGreaterThanOrEqual(0);
      expect(x + height / 2).toBeLessThanOrEqual(600);
      expect(y - width / 2).toBeGreaterThanOrEqual(0);
      expect(y + width / 2).toBeLessThanOrEqual(800);
    }
  });
});
