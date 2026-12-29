import { describe, expect, it } from 'vitest';
import { bestDistance, scorePage, tidy } from './score.ts';

describe('tidy', () => {
  it('leaves out marks, stretching signs and direction marks, and reads all digits alike', () => {
    expect(tidy('\u200Fمُحَمَّد كتـــاب ٢٠١٤ ۵')).toBe('محمد كتاب 2014 5');
  });
  it('takes shapes for their letters, and letters of one look for the Arabic one', () => {
    expect(tidy('ﻻ علی کتاب')).toBe('لا علي كتاب');
  });
  it('leaves out punctuation, but not inside a number', () => {
    expect(tidy('نعم، 12.5% (15/06/2026).')).toBe('نعم 12.5 15/06/2026');
    expect(tidy('٣٫٥ و ١٬٢٠٠')).toBe('3.5 و 1,200');
  });
});

describe('bestDistance', () => {
  it('finds a line anywhere in the text', () => {
    expect(bestDistance('second line', 'first line second line third')).toBe(0);
    expect(bestDistance('second line', 'first line secand lin third')).toBe(2);
    expect(bestDistance('abc', '')).toBe(3);
  });
});

describe('scorePage', () => {
  const lines = ['one two three', 'four 5 six'];
  it('does not count the order of lines as wrong letters', () => {
    const score = scorePage(lines, 'four 5 six\none two three');
    expect(score.letterErrors).toBe(0);
    expect(score.inOrderErrors).toBeGreaterThan(0);
    expect(score).toMatchObject({ words: 6, wordsMissing: 0, wordsExtra: 0 });
  });
  it('does not count spaces as letters, only as words', () => {
    const score = scorePage(['المصنفات الأدبية'], 'المصن فات الأدبية');
    expect(score).toMatchObject({ letters: 15, letterErrors: 0, wordsMissing: 1, wordsExtra: 2 });
  });
  it('counts words and numbers by how often they stand there', () => {
    const score = scorePage(['a a 12.5', 'b 7'], 'a 9612.5 b 7 c');
    expect(score).toMatchObject({
      words: 5,
      wordsMissing: 2,
      wordsExtra: 2,
      numbers: 2,
      numbersMissing: 1,
    });
  });
});
