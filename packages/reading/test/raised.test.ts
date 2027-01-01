import { describe, expect, test } from 'vitest';
import { placedWords, readPage, textOf, type Letter } from '../src/index.ts';

/** Letters half as wide as high, from a place on. */
const at = (text: string, left: number, baseline: number, size = 10, isFirst = true): Letter[] =>
  Array.from(text, (letter, nth) => ({
    ...{ text: letter, left: left + (nth * size) / 2, right: left + ((nth + 1) * size) / 2 },
    ...{ top: baseline - size * 0.8, bottom: baseline + size * 0.2, baseline, size, turn: 0 },
    isFirst: isFirst && nth === 0,
  }));
const read = (...letters: Letter[][]) => textOf(readPage(letters.flat()));

describe('small raised signs', () => {
  // As TeX sets the names above a paper: raised by more than a third of the size of the letters.
  const names = [
    ...at('Ada Gal', 100, 200),
    ...at('*+', 135, 196.2, 7),
    ...at(',', 142.5, 200),
    ...at('Ben Eich', 155, 200),
    ...at('*', 195, 196.2, 7),
    ...at(',', 199, 200),
  ];

  test('stand after their word, without a line or a space of their own', () => {
    expect(read(names)).toBe('Ada Gal*+, Ben Eich*,');
    expect(read(names, at('The next line of the page', 100, 214))).toBe(
      'Ada Gal*+, Ben Eich*,\nThe next line of the page',
    );
  });

  test('belong to the box of their word', () => {
    const [, second] = placedWords(readPage(names));
    expect(second?.text).toBe('Gal*+,');
    expect(second?.box[2]).toBeCloseTo(147.5, 1);
  });

  test('several notes at the end of a line all go to it', () => {
    expect(read(at('as others found', 100, 200), at('12,13,14', 175, 196, 6))).toBe(
      'as others found12,13,14',
    );
  });

  test('of one group stay together, where they stand a little higher or lower', () => {
    const group = [
      ...at('(', 105, 195.9, 7),
      ...at('i', 108.5, 196.2, 7),
      ...at(')', 112, 195.9, 7),
    ];
    expect(read(at('H', 100, 200), group, at('is', 120, 200))).toBe('H(i) is');
  });

  test('stand at the left of an Arabic word', () => {
    const word = [...at('ملك', 100, 200)].reverse().map((one, nth) => ({
      ...{ ...one, left: 100 + nth * 5, right: 105 + nth * 5 },
      isFirst: nth === 0,
    }));
    expect(read(word, at('3', 96.5, 196, 7))).toBe('ملك3');
  });
});

test('a raised number after a number stays apart from it, so that no other number is read', () => {
  const line = [...at('made 400', 100, 200), ...at('5', 140, 196.2, 7), ...at('in all', 147, 200)];
  expect(read(line)).toBe('made 400 5 in all');
  const signs = [...at('5', 100, 200), ...at('*', 105, 196.2, 7), ...at('m', 112, 200)];
  expect(read(signs)).toBe('5* m');
  // In a poor scan every letter has a size and a height of its own.
  const scan = [...at('3', 100, 200), ...at('1', 105, 197, 7), ...at('8', 108.5, 199, 8)];
  expect(read(scan)).toBe('318');
});

describe('small text that is no raised sign', () => {
  test('a small line that goes on beside a large word stays a line', () => {
    const small = at('a line of small print beside it', 126, 192, 7);
    expect(read(at('Title', 100, 200, 10), small)).toContain('\n');
  });

  test('a small word above the next word of the line stays above it', () => {
    const line = at('The total of it', 100, 200);
    expect(read(line, at('note', 120, 190, 6))).toBe('note\nThe total of it');
  });

  test('a small label above what was filled in stays above it', () => {
    expect(read(at('SEX', 125, 195.5, 7), at('00-00', 100, 200), at('MALE', 137, 200))).toContain(
      'SEX\n',
    );
  });

  test('a label in spaced letters does not get in between the figures below it', () => {
    const spread = (text: string, left: number, baseline: number, size: number) =>
      Array.from(text).flatMap((letter, nth) =>
        at(letter, left + nth * 9, baseline, size, nth === 0),
      );
    const seen = read(spread('NUMBER', 105.2, 195.5, 7), spread('0000000', 100, 200, 10));
    expect(seen.replaceAll(/[ \t]/g, '')).toBe('NUMBER\n0000000');
  });

  test('a small sign over a longer one below the line does not part that', () => {
    const below = at('site', 105, 202.5, 7);
    expect(read(at('s', 100, 200), below, at('2', 106, 195.5, 7), at('end', 125, 200))).toBe(
      '2\nssite end',
    );
  });

  test('a small sign that stands apart is a line of its own', () => {
    expect(read(at('Title', 100, 200), at('1', 131, 196, 7))).not.toBe('Title1');
  });
});
