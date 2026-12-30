import { recognisedProblems } from '@pdf-tools/reading';
import { describe, expect, test } from 'vitest';
import { recognisedPage } from './page.ts';
import type { RawLine, RawWord } from './tesseract.ts';

const word = (text: string, x0: number, x1: number, y0 = 100, y1 = 130): RawWord => ({
  text,
  confidence: 90,
  bbox: { x0, y0, x1, y1 },
});
const line = (words: RawWord[], isLtr = false, baseline = 124): RawLine => ({
  isLtr,
  words,
  baseline: { x0: 0, y0: baseline - 1, x1: 1000, y1: baseline + 1 },
});
/** A page of 600 by 800 points, drawn with 1200 by 1600 dots. */
const pageOf = (lines: RawLine[], language = 'ar') =>
  recognisedPage(lines, {
    page: 4,
    size: [600, 800],
    picture: { width: 1200, height: 1600 },
    slant: 1.5,
    unread: 0.1,
    language,
  });
const problems = (page: ReturnType<typeof pageOf>) =>
  recognisedProblems({ languages: ['ar'], pages: [page] });

describe('recognisedPage', () => {
  test('places are in points, and confidence is a share', () => {
    const page = pageOf([line([word('كتاب', 500, 600), word('2025', 400, 480)])]);
    expect(page).toEqual({
      page: 4,
      width: 600,
      height: 800,
      slant: 1.5,
      direction: 'rtl',
      unread: 0.1,
      lines: [
        {
          direction: 'rtl',
          box: [200, 50, 300, 65],
          baseline: 62,
          words: [
            { text: 'كتاب', box: [250, 50, 300, 65], direction: 'rtl', confidence: 0.9 },
            { text: '2025', box: [200, 50, 240, 65], direction: 'ltr', confidence: 0.9 },
          ],
        },
      ],
    });
    expect(problems(page)).toEqual([]);
  });

  test('the two dots of a Spanish ü that were read as something else', () => {
    const read = (texts: string[], language: string) =>
      pageOf(
        [
          line(
            texts.map((text, at) => word(text, at * 200, at * 200 + 150)),
            true,
          ),
        ],
        language,
      ).lines[0]?.words.map(({ text }) => text);
    const texts = ['antigúedad', 'antigtiedad', 'ANTIGÚEDAD', 'antiguedad', 'lingúística'];
    expect(read(texts, 'es')).toEqual([
      ...['antigüedad', 'antigüedad', 'ANTIGÜEDAD', 'antigüedad', 'lingüística'],
    ]);
    const others = ['higiene', 'sigue', 'algún', 'segura', 'regiones', 'según'];
    expect(read(others, 'es')).toEqual(others);
    expect(read(texts, 'pt')).toEqual(texts);
  });

  test('numbers and Latin words run from the left, also with the digits ٠ to ٩', () => {
    const texts = ['٢٠٢٣', 'Koha', '(12.5%)', 'وKoha', '.'];
    const page = pageOf([
      line(texts.map((text, at) => word(text, 900 - at * 100, 980 - at * 100))),
    ]);
    const directions = page.lines[0]?.words.map(({ direction }) => direction);
    expect(directions).toEqual(['ltr', 'ltr', 'ltr', 'rtl', 'rtl']);
    expect(problems(page)).toEqual([]);
  });

  test('a word is as it is typed: no signs for the direction, no shapes, no spaces', () => {
    const page = pageOf([
      line([word('\u200Fﻻ\u200E', 500, 600), word('a b', 300, 400), word(' ', 200, 210)]),
    ]);
    expect(page.lines[0]?.words.map(({ text }) => text)).toEqual(['لا', 'ab']);
    expect(problems(page)).toEqual([]);
  });

  test.each([
    ['2030-2021', '2021-2030'],
    ['(2-4)', '(4-2)'],
    ['0142-555.', '555-0142.'],
    ['15/01/2025', '15/01/2025'],
    ['كوفيد-19', 'كوفيد-19'],
    ['-5', '-5'],
    ['كتاب,', 'كتاب،'],
    ['2015,', '2015،'],
    ['3,482', '3,482'],
    ['Koha;', 'Koha؛'],
    ['كتاب?', 'كتاب؟'],
    [',', '،'],
    // A word in Latin letters came from the left.
    ['report-2020-2021', 'report-2020-2021'],
  ])('%s in an Arabic line is typed %s, and stays in an English one', (seen, typed) => {
    const textIn = (isLtr: boolean) =>
      pageOf([line([word(seen, 500, 600)], isLtr)]).lines[0]?.words[0]?.text;
    expect(textIn(false)).toBe(typed);
    expect(textIn(true)).toBe(seen);
  });

  test('a line without words is left out', () => {
    expect(pageOf([line([word(' ', 1, 2)]), line([])]).lines).toEqual([]);
  });

  test('the baseline stays inside of the box of the line', () => {
    const page = pageOf([line([word('كتاب', 500, 600)], false, 300)]);
    expect(page.lines[0]?.baseline).toBe(65);
  });

  test('most letters decide which way a page runs, and its language if there are none', () => {
    const latin = line([word('library', 100, 300)], true);
    const arabic = line([word('كتاب', 500, 600)]);
    expect(
      pageOf([latin, line([word('of', 1, 9), word('books', 20, 90)], true), arabic]).direction,
    ).toBe('ltr');
    expect(
      pageOf([arabic, line([word('مكتبة', 1, 9)]), line([word('a', 1, 9)], true)]).direction,
    ).toBe('rtl');
    expect(pageOf([]).direction).toBe('rtl');
    expect(pageOf([], 'es').direction).toBe('ltr');
  });
});
