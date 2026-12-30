import { expect, test } from 'vitest';
import { layouts } from '../../fixtures/layouts.ts';
import { alike, inkOf, looksAt, meanOf, pagesOf, type Seen } from './alike.ts';

const page = (more: Partial<Seen> = {}): Seen => ({
  width: 600,
  height: 800,
  words: [],
  shades: [],
  rules: [],
  pictures: [],
  ink: inkOf(600, 800, () => 0),
  ...more,
});
const word = (text: string, box: readonly [number, number, number, number], more = {}) => ({
  text,
  box,
  size: 10,
  isBold: false,
  isSerif: false,
  colour: '000000',
  ...more,
});

test('a page is like itself, and an empty one has nothing to be unlike in', () => {
  const full = page({
    words: [word('one', [60, 100, 80, 110])],
    shades: [[60, 200, 300, 220]],
    ink: inkOf(600, 800, (x, y) => (x < 300 && y < 100 ? 1 : 0)),
  });
  const same = alike(full, full);
  expect(same).toMatchObject({ picture: 1, words: 1, places: 1, sizes: 1, shades: 1 });
  expect(same.rules).toBeUndefined();
  expect(alike(page(), page())).toMatchObject({ picture: 1, words: 1 });
});

test('ink at another place counts against the picture, and text that is missing against the words', () => {
  const left = page({ ink: inkOf(600, 800, (x) => (x < 300 ? 1 : 0)) });
  const top = page({ ink: inkOf(600, 800, (_, y) => (y < 400 ? 1 : 0)) });
  // A quarter of the page has both, three quarters have one or the other.
  expect(alike(left, top).picture).toBeCloseTo(1 / 3, 1);
  const two = page({ words: [word('one', [60, 100, 80, 110]), word('two', [90, 100, 110, 110])] });
  const one = page({ words: [word('one', [60, 300, 80, 310], { size: 14, isBold: true })] });
  // Two of the three words are a pair.
  expect(alike(two, one)).toMatchObject({ places: 0, sizes: 0, bold: 0, colours: 1 });
  expect(alike(two, one).words).toBeCloseTo(2 / 3);
});

test('a shade that is gone and lines that nobody drew are each nothing in common', () => {
  const shaded = page({ shades: [[60, 200, 300, 220]] });
  const lined = page({ rules: [[60, 200, 300, 200.5]] });
  expect(alike(shaded, lined)).toMatchObject({ shades: 0, rules: 0 });
});

test('what the PDF draws and Word shows as a picture is judged by its ink alone', () => {
  const lines: Seen['rules'] = [
    [60, 200, 60.5, 300],
    [60, 300, 200, 300.5],
  ];
  const chart = page({ shades: [[80, 220, 120, 300]], rules: lines });
  const shown = page({ pictures: [[59, 199, 201, 301]] });
  const same = alike(chart, shown);
  expect([same.pictures, same.shades, same.rules]).toEqual([undefined, undefined, undefined]);
  // What lies outside of it still counts.
  const more = page({ ...chart, shades: [...chart.shades, [60, 400, 300, 420]] });
  expect(alike(more, shown).shades).toBe(0);
  // One where nothing is drawn is one too many, and one of the PDF at a wrong place is wrong.
  expect(alike(page(), shown).pictures).toBe(0);
  const photo = page({ ...chart, pictures: [[300, 500, 442, 602]] });
  expect(alike(photo, shown)).toMatchObject({ pictures: 0, shades: 0, rules: 0 });
});

test('what stands in the upper and lower tenth of a page is counted by itself', () => {
  const both = [word('letterhead', [60, 30, 100, 40]), word('text', [60, 300, 80, 310])];
  expect(alike(page({ words: both }), page({ words: both.slice(1) })).edges).toBe(0);
  expect(alike(page({ words: both.slice(1) }), page({ words: both })).edges).toBeUndefined();
});

test('a mean leaves out the pages that have nothing to compare', () => {
  const pages = [alike(page({ shades: [[0, 0, 50, 50]] }), page()), alike(page(), page())];
  expect(meanOf(pages)).toMatchObject({ picture: 1, shades: 0 });
});

test('of a long file, forty pages from the first to the last are looked at', () => {
  expect(looksAt(3)).toEqual([0, 1, 2]);
  const some = looksAt(1000);
  expect([some.length, new Set(some).size, some[0], some.at(-1)]).toEqual([40, 40, 0, 999]);
  // A page that the other file does not have has no picture either.
  expect(pagesOf(layouts.letter(), [1, 7]).pages.map((one) => one !== undefined)).toEqual([
    true,
    false,
  ]);
});

test('the made files are what they say', () => {
  const counts = Object.values(layouts).map((make) => pagesOf(make()).count);
  expect(counts).toEqual([5, 2, 2, 2, 2]);
  const [first, second] = pagesOf(layouts.benefits()).pages;
  expect(first?.pictures).toHaveLength(1);
  expect(second?.pictures).toHaveLength(1);
  expect(second?.shades.length).toBeGreaterThan(40);
  expect(second?.words.map(({ text }) => text)).toContain('anaesthetists');
  const arabic = pagesOf(layouts['letter-arabic']()).pages[0];
  expect(arabic?.words.map(({ text }) => text)).toEqual(
    expect.arrayContaining(['نجارة', 'المكتبة', '18,402.50']),
  );
});
