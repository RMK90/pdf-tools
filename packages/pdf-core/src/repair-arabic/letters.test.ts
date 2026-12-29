import { describe, expect, test } from 'vitest';
import { isSameShape, meaningOf, saysNothing } from './letters.ts';
import { lettersOfName } from './names.ts';

describe('what a sign means', () => {
  test.each([
    ['a letter', 0x0644, 'ل'],
    ['a shape of a letter', 0xfedf, 'ل'],
    ['a pair', 0xfefb, 'لا'],
    ['a vowel mark that stands alone', 0xfe70, 'ً'],
    ['a sign that only one font knows', 0xf0b7, undefined],
    ['nothing', 0xfffd, undefined],
    ['a control sign', 0x0a, undefined],
    // Fonts put it under the dots of several letters.
    ['a letter without its dots', 0x066e, undefined],
  ])('%s', (_, code, letters) => {
    expect(meaningOf(code)).toBe(letters);
  });

  test('an entry of a table can say nothing', () => {
    expect(['', '\0', '\uFFFD', '\uE001', '\u200B'].every(saysNothing)).toBe(true);
    expect([' ', 'ل', 'لا', 'a'].some(saysNothing)).toBe(false);
  });

  test('letters that share a shape are told apart by the program, not by the font', () => {
    expect(isSameShape('ي', 'ی')).toBe(true);
    expect(isSameShape('ب', 'ن')).toBe(true);
    expect(isSameShape('لأ', 'لا')).toBe(true);
    expect(isSameShape('٤', '۴')).toBe(true);
    expect(isSameShape('لله', 'الله')).toBe(true);
    expect(isSameShape('ى', 'لى')).toBe(false);
    expect(isSameShape('ي', 'ـ')).toBe(false);
  });
});

describe('letters from the name of a sign', () => {
  test.each([
    ['uni0649', 'ى'],
    ['uni06440649', 'لى'],
    ['uniFEDF', 'ل'],
    ['uniFEFB.liga', 'لا'],
    ['u0644', 'ل'],
    ['uni0644_uni0627.fina', 'لا'],
    ['lam_alef-ar.fina', 'لا'],
    ['tehmarbutafinal', 'ة'],
    ['noonisolated', 'ن'],
    ['alefwithhamzaaboveisolated', 'أ'],
    ['lamwithalefisolated', 'لا'],
    ['lamalefhamzaabovefinalarabic', 'لأ'],
    ['alefmaksurafinal', 'ى'],
    ['yehwithhamzaaboveinitial', 'ئ'],
    ['lamwithalefhamzaaboveisolatedd', 'لأ'],
    ['shaddawithkasralow', '\u0651\u0650'],
    ['arabicindicdigitone', '١'],
    ['sevenarabic', '٧'],
    ['arabiccomma', '،'],
    ['afii57444', 'ل'],
    ['afii57470', 'ه'],
    ['tatweel', 'ـ'],
    ['space', ' '],
    ['parenleft', '('],
    ['seven', '7'],
    ['A', 'A'],
  ])('%s', (name, letters) => {
    expect(lettersOfName(name)).toBe(letters);
  });

  test.each(['.notdef', 'g123', 'uniF0B7', 'uni12', 'uniD800', 'alefbet', 'glyph7', '', 'lam_g12'])(
    '"%s" says nothing',
    (name) => {
      expect(lettersOfName(name)).toBeUndefined();
    },
  );

  test('a name of any length is read at once', () => {
    expect(lettersOfName('alef'.repeat(50_000))).toBeUndefined();
    expect(lettersOfName(`uni${'0644'.repeat(50_000)}`)).toBeUndefined();
  });
});
