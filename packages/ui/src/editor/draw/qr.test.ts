import { describe, expect, test } from 'vitest';
import { decode, readQr } from '../../../../../fixtures/qr-reader.ts';
import { formatOf, MOST_BYTES, qrCode, repairOf, versionOf } from './qr.ts';

/** Bytes as the standard writes them. */
const hex = (words: string) => words.split(' ').map((word) => parseInt(word, 16));

describe('published examples', () => {
  test('the repair words of the example in the standard (ISO/IEC 18004, Annex I: 01234567, 1-M)', () => {
    const data = hex('10 20 0C 56 61 80 EC 11 EC 11 EC 11 EC 11 EC 11');
    expect(repairOf(data, 10)).toEqual(hex('A5 24 D4 C1 ED 36 C7 87 2C 55'));
  });

  test('the repair words of "HELLO WORLD" in 1-M, as text books work it out', () => {
    const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
    expect(repairOf(data, 10)).toEqual([196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
  });

  test('what a code says of itself: level M with mask 5, and version 7 (Annexes C and D)', () => {
    expect(formatOf(5).toString(2).padStart(15, '0')).toBe('100000011001110');
    expect(versionOf(7).toString(2).padStart(18, '0')).toBe('000111110010010100');
  });

  test('all masks for level M, as the table of the standard lists them', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((mask) => formatOf(mask).toString(16))).toEqual(
      '5412 5125 5e7c 5b4b 45f9 40ce 4f97 4aa0'.split(' '),
    );
  });
});

describe('read again by code that shares nothing with this', () => {
  const link = (length: number) => `https://example.com/${'aB3-'.repeat(60)}`.slice(0, length);
  // The most bytes that each size holds, and one more.
  test.each([
    [14, 1],
    [15, 2],
    [26, 2],
    [27, 3],
    [42, 3],
    [62, 4],
    [84, 5],
    [106, 6],
    [122, 7],
    [152, 8],
    [180, 9],
    [181, 10],
    [213, 10],
  ])('%i letters, in size %i', (length, version) => {
    const text = link(length);
    const rows = qrCode(text);
    if (rows === undefined) throw new Error('No code');
    expect(rows).toHaveLength(version * 4 + 17);
    expect(decode(rows)).toMatchObject({ text, version, level: 'M' });
  });

  test('in a picture, whichever way it is turned', () => {
    const text = 'mailto:ann@example.com?subject=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7';
    const rows = qrCode(text) ?? [];
    const [unit, side] = [5, (rows.length + 8) * 5];
    const isDark = (x: number, y: number) =>
      rows[Math.floor(y / unit) - 4]?.[Math.floor(x / unit) - 4] === true;
    const ways: readonly ((x: number, y: number) => boolean)[] = [
      isDark,
      (x, y) => isDark(y, side - 1 - x),
      (x, y) => isDark(side - 1 - x, side - 1 - y),
      (x, y) => isDark(side - 1 - y, x),
    ];
    for (const way of ways)
      expect(readQr({ width: side, height: side, isDark: way })?.text).toBe(text);
  });

  test('a wrong square is noticed', () => {
    const rows = (qrCode('https://example.com/') ?? []).map((row) => [...row]);
    const last = rows.at(-1);
    if (last === undefined) throw new Error('No code');
    last[last.length - 1] = last.at(-1) !== true;
    expect(() => decode(rows)).toThrow('A block is damaged');
  });
});

test('what no longer fits is refused', () => {
  expect(MOST_BYTES).toBe(213);
  expect(qrCode('a'.repeat(MOST_BYTES + 1))).toBeUndefined();
  // Counted in bytes, of which an Arabic letter takes two.
  expect(qrCode('م'.repeat(107))).toBeUndefined();
  expect(qrCode('م'.repeat(106))).toBeDefined();
});

test('the mask with the fewest patterns that disturb a reader is taken', () => {
  const masks = new Set(
    Array.from({ length: 30 }, (_, at) =>
      decode(qrCode(`https://example.com/${String(at)}`) ?? []),
    ).map(({ mask }) => mask),
  );
  expect(masks.size).toBeGreaterThan(3);
});
