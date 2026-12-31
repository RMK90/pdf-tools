import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import { sfnt, listTable } from '../../../../fixtures/font-list.ts';
import { Steps } from '../../../../fixtures/steps.ts';
import { fontFiles } from '../text/font-files.ts';
import { lettersInFont } from './font-list.ts';

const sorted = (list: ReadonlyMap<number, ReadonlySet<string>>) =>
  [...list].map(([sign, letters]) => [sign, [...letters].sort()] as const);

describe('the list of letters in a font', () => {
  test('is read as the engine reads it', () => {
    const file = readFileSync(fontFiles.arabic);
    const list = lettersInFont(file);
    const font = new mupdf.Font('list', file);
    expect(list.size).toBeGreaterThan(300);
    for (const letter of 'ابتلاىيةء٣') {
      const sign = font.encodeCharacter(letter);
      expect(list.get(sign), letter).toContain(letter);
    }
  });

  test('gives every letter that one sign serves for, whatever shape it has there', () => {
    const file = sfnt({
      cmap: listTable([
        [0x64a, 0x64b, 7],
        [0xfeed, 0xfeed, 7],
        [0xfedf, 0xfedf, 9],
        [0xf041, 0xf041, 10],
      ]),
    });
    expect(sorted(lettersInFont(file))).toEqual([
      [7, ['و', 'ي']],
      [8, ['ً']],
      [9, ['ل']],
    ]);
  });

  test('is read in the long form too', () => {
    const file = sfnt({ cmap: listTable([[0x644, 0x645, 3]], 12) });
    expect(sorted(lettersInFont(file))).toEqual([
      [3, ['ل']],
      [4, ['م']],
    ]);
  });
});

describe('a broken font', () => {
  test.each([
    ['nothing', new Uint8Array()],
    ['no font', new TextEncoder().encode('%PDF-1.7 and more of it')],
    ['a font without a list', sfnt({ glyf: new Uint8Array(10) })],
    ['a list that is empty', sfnt({ cmap: new Uint8Array() })],
    ['a list cut in the middle', sfnt({ cmap: listTable([[0x644, 0x650, 3]]).subarray(0, 30) })],
    [
      'a list that ends beyond the file',
      sfnt({ cmap: listTable([[0x644, 0x645, 3]]) }).subarray(0, 40),
    ],
  ])('%s says nothing', (_, file) => {
    expect(lettersInFont(file).size).toBe(0);
  });

  test('ranges of millions, over and over, are given up at once', () => {
    const many = Array.from({ length: 5000 }, () => [0, 0x7fffffff, 0] as const);
    const file = sfnt({ cmap: listTable(many, 12) });
    // The first range alone is more than any font has, so not one more is read.
    const steps = new Steps(30);
    steps.ofCalls(DataView.prototype, 'getUint32', () => lettersInFont(file));
    // A look too many ends the reading like a broken file does, so the count itself is asked.
    expect(steps.taken).toBeGreaterThan(3);
    expect(steps.taken).toBeLessThanOrEqual(30);
  });
});
