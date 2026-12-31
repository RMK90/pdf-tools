import { describe, expect, test } from 'vitest';
import {
  partsOfRecognised,
  readBlocks,
  scannedTables,
  textOfBlock,
  type Box,
  type PageParts,
  type RecognisedLine,
  type RecognisedPage,
  type Table,
} from '../src/index.ts';

/** Tables of pages that were read from pictures, by the lines that are drawn there (docs/tools/scan-to-excel.md). */
type Written = readonly [text: string, left: number, baseline: number];

function line([text, left, baseline]: Written): RecognisedLine {
  const isRtl = /\p{Script=Arabic}/u.test(text);
  let along = left;
  const words = text.split(' ').map((word) => {
    const box: Box = [along, baseline - 7, along + word.length * 5, baseline + 1];
    along = box[2] + 3;
    return { text: word, box, direction: 'ltr' as const, confidence: 0.9 };
  });
  const own = isRtl
    ? words.map((word, at) => ({
        ...word,
        text: words[words.length - 1 - at]?.text ?? '',
        direction: 'rtl' as const,
      }))
    : words;
  return {
    box: [left, baseline - 7, along - 3, baseline + 1],
    baseline,
    direction: isRtl ? 'rtl' : 'ltr',
    words: isRtl ? own.toReversed() : own,
  };
}
const across = (y: number, from = 50, to = 450): Box => [from, y - 0.5, to, y + 0.5];
const upright = (x: number, from: number, to: number): Box => [x - 0.5, from, x + 0.5, to];

function tablesOf(written: readonly Written[], drawnLines: readonly Box[], isOn = true): Table[] {
  const page: RecognisedPage = {
    page: 0,
    width: 500,
    height: 700,
    slant: 0,
    direction: 'ltr',
    unread: 0,
    lines: written.map(line),
    drawnLines,
  };
  const parts = partsOfRecognised([page], isOn ? scannedTables : undefined);
  return readBlocks([parts.get(0) as PageParts], new Map()).pages.flatMap(({ sections }) =>
    sections.flatMap(({ blocks }) => blocks.filter((block) => block.kind === 'table')),
  );
}
const textsOf = (table: Table | undefined): string[][] =>
  (table?.rows ?? []).map((cells) =>
    cells.map(({ blocks }) => blocks.map(textOfBlock).join(' ').trim()),
  );

const names = ['Copper', 'Nickel', 'Cobalt', 'Tin'];
const rows = names.flatMap((name, at): Written[] => [
  [name, 60, 130 + at * 20],
  [`1${String(at)}4.5`, 260, 130 + at * 20],
  [`8${String(at)}2.1`, 370, 130 + at * 20],
]);
const head: Written[] = [
  ['Metal', 60, 105],
  ['1950', 260, 105],
  ['1951', 370, 105],
];
const wanted = [
  ['Metal', '1950', '1951'],
  ...names.map((name, at) => [name, `1${String(at)}4.5`, `8${String(at)}2.1`]),
];

describe('tables on a scanned page', () => {
  test('are found by lines that are broken and do not meet', () => {
    const lines = [
      across(90, 52, 446),
      across(112),
      across(200, 50, 440),
      upright(240, 94, 140),
      upright(241, 149, 197),
      upright(350, 93, 196),
    ];
    expect(textsOf(tablesOf([...head, ...rows], lines)[0])).toEqual(wanted);
  });

  test('need no line at the sides, above or below', () => {
    const lines = [upright(240, 92, 198), upright(350, 92, 198), across(112)];
    expect(textsOf(tablesOf([...head, ...rows], lines)[0])).toEqual(wanted);
  });

  test('have no sign for a line that is drawn', () => {
    const lines = [
      across(90),
      across(112),
      across(200),
      upright(240, 90, 200),
      upright(350, 90, 200),
    ];
    const signs: Written[] = [
      ['|', 238, 130],
      ['l', 348, 150],
    ];
    expect(textsOf(tablesOf([...head, ...rows, ...signs], lines)[0])).toEqual(wanted);
  });

  test('have names of two lines in one row, with the figures beside the last', () => {
    const lines = [
      across(90),
      across(112),
      across(220),
      upright(240, 90, 220),
      upright(350, 90, 220),
    ];
    const written: Written[] = [
      ...head,
      ['12', 60, 130],
      ['Copper and what', 80, 130],
      ['is made of it', 80, 142],
      ['104.5', 260, 142],
      ['802.1', 370, 142],
      ['Nickel', 80, 160],
      ['114.5', 260, 160],
      ['812.1', 370, 160],
      ['Cobalt', 80, 178],
      ['124.5', 260, 178],
      ['822.1', 370, 178],
    ];
    const [table] = tablesOf(written, lines);
    expect(textsOf(table).filter((row) => row.includes('104.5'))).toHaveLength(1);
    expect(
      textsOf(table)
        .find((row) => row.includes('114.5'))
        ?.join(' '),
    ).toMatch(/Nickel/);
  });

  test('keep a dash that says that there is nothing', () => {
    const lines = [
      across(90),
      across(112),
      across(200),
      upright(240, 90, 200),
      upright(350, 90, 200),
    ];
    const written = [...head, ...rows].map(([text, x, y]): Written =>
      x === 260 && y > 110 ? ['—', x + 40, y] : [text, x, y],
    );
    expect(textsOf(tablesOf(written, lines)[0]).slice(1)).toEqual(
      names.map((name, at) => [name, '—', `8${String(at)}2.1`]),
    );
  });

  test('of words alone need a line around every cell', () => {
    const words = (all: readonly string[][]): Written[] =>
      all.flatMap((row, at) =>
        row.map((text, column): Written => [text, 60 + column * 200, 104 + at * 20]),
      );
    const texts = [
      ['Method', 'Use'],
      ['Clear', 'Within a house'],
      ['Purge', 'Before a sale'],
    ];
    const boxes = [90, 110, 130, 150].map((y) => across(y));
    expect(textsOf(tablesOf(words(texts), [...boxes, upright(250, 90, 150)])[0])).toEqual(texts);
    expect(tablesOf(words(texts), [across(90), across(150), upright(250, 90, 150)])).toEqual([]);
  });

  test('are not the columns of a newspaper', () => {
    const written = Array.from({ length: 20 }, (_, at): Written[] => [
      [`the council met on ${String(at + 1)} May 1950`, 55, 110 + at * 12],
      [`a second story of ${String(at + 3)} long lines`, 255, 110 + at * 12],
    ]).flat();
    expect(tablesOf(written, [across(90), across(360), upright(250, 92, 358)])).toEqual([]);
    // With short lines between its items, as in a gazette.
    const items = Array.from({ length: 12 }, (_, at): Written[] => [
      [`by decree ${'abcdefghijkl'[at] ?? ''} of this month the council`, 55, 104 + at * 12],
      // Some of its lines are only a year.
      [at > 0 && at < 4 ? '1995.' : 'director of the office is named', 255, 104 + at * 12],
    ]).flat();
    const drawn = [90, 145, 193, 240].map((y) => across(y));
    expect(tablesOf(items, [...drawn, upright(250, 90, 240)])).toEqual([]);
  });

  test('are not the boxes of a form, or its numbered lines', () => {
    const boxes = [90, 130, 170, 210].map((y) => across(y));
    const form = ['Your name', 'Home address', 'Foreign country'].flatMap((name, at): Written[] => [
      [name, 55, 98 + at * 40],
      ['Number', 255, 98 + at * 40],
    ]);
    expect(tablesOf(form, [...boxes, upright(250, 90, 210)])).toEqual([]);
    const numbered = Array.from({ length: 6 }, (_, at): Written[] => [
      [`Add the lines above and enter it`, 55, 105 + at * 16],
      [String(at + 11), 260, 105 + at * 16],
    ]).flat();
    expect(tablesOf(numbered, [across(90), across(190), upright(250, 90, 190)])).toEqual([]);
    const names = ['1a Your name', '2a Joint return', '3 Current address'];
    const low = names.flatMap((name, at): Written[] => [
      [name, 55, 104 + at * 20],
      ['Social security number', 255, 104 + at * 20],
    ]);
    const lines = [90, 110, 130, 150].map((y) => across(y));
    expect(tablesOf(low, [...lines, upright(250, 90, 150)])).toEqual([]);
    const again = ['Country', 'Address', 'Country'].flatMap((name, at): Written[] => [
      [name, 55, 104 + at * 20],
      [name === 'Country' ? 'Postal code' : 'Street', 255, 104 + at * 20],
    ]);
    expect(tablesOf(again, [...lines, upright(250, 90, 150)])).toEqual([]);
  });

  test('are looked for only by a build that gives the finder', () => {
    const lines = [
      across(90),
      across(112),
      across(200),
      upright(240, 90, 200),
      upright(350, 90, 200),
    ];
    expect(tablesOf([...head, ...rows], lines, false)).toEqual(
      tablesOf([...head, ...rows], [], false),
    );
  });
});
