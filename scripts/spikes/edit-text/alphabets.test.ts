import { describe, expect, it } from 'vitest';
import {
  canWrite,
  COMMON_WORDS,
  formsOf,
  holdsAlphabet,
  shapeOfListed,
  shapeOfName,
} from './alphabets.ts';

const latin = (letters: string) => new Set(letters);
const ALL = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

describe('"holds the whole alphabet"', () => {
  it('asks for every letter of the language, large and small', () => {
    expect(holdsAlphabet(latin(ALL), 'en')).toBe(true);
    expect(holdsAlphabet(latin(ALL.replace('q', '')), 'en')).toBe(false);
    expect(holdsAlphabet(latin(ALL.toUpperCase()), 'en')).toBe(false);
    expect(holdsAlphabet(latin(ALL), 'de')).toBe(false);
    expect(holdsAlphabet(latin(`${ALL}äöüßÄÖÜ`), 'de')).toBe(true);
  });
  it('asks for every shape of an Arabic letter', () => {
    const shapes = new Set<string>();
    for (let code = 0xfe80; code <= 0xfefc; code++)
      for (const one of shapeOfListed(code)) shapes.add(one);
    expect(holdsAlphabet(shapes, 'ar')).toBe(true);
    shapes.delete('عm');
    expect(holdsAlphabet(shapes, 'ar')).toBe(false);
  });
});

describe('the shapes of Arabic letters', () => {
  it('follow from their neighbours', () => {
    expect(formsOf('عمل')).toEqual(['عi', 'مm', 'لf']);
    expect(formsOf('دار')).toEqual(['دa', 'اa', 'رa']);
    expect(formsOf('سلام')).toEqual(['سi', 'لاf', 'مa']);
    expect(formsOf('ماء')).toEqual(['مi', 'اf', 'ءa']);
    // Vowel marks stand on a letter and change nothing.
    expect(formsOf('عُمَل')).toEqual(['عi', 'ُ', 'مm', 'َ', 'لf']);
  });
  it('are read from lists and names', () => {
    expect(shapeOfListed(0xfecc)).toEqual(['عm']);
    expect(shapeOfListed(0xfefb)).toEqual(['لاa']);
    expect(shapeOfName('uniFECB')).toEqual(['عi']);
    expect(shapeOfName('ainfinalarabic')).toEqual(['عf']);
    expect(shapeOfName('uni0639.medi')).toEqual(['عm']);
    expect(shapeOfName('uni0639')).toEqual(['عa']);
    expect(shapeOfName('g12')).toEqual([]);
  });
});

describe('whether a word can be written', () => {
  it('needs every letter of it', () => {
    expect(canWrite('Haus', latin('Hausm'))).toBe(true);
    expect(canWrite('Hausrat', latin('Hausm'))).toBe(false);
    expect(canWrite('عمل', new Set(['عi', 'مm', 'لf']))).toBe(true);
    expect(canWrite('عمل', new Set(['عa', 'مm', 'لf']))).toBe(false);
  });
  it('has words of every language to try, each once', () => {
    for (const words of Object.values(COMMON_WORDS)) {
      expect(new Set(words).size).toBe(words.length);
      expect(words.length).toBeGreaterThanOrEqual(100);
    }
  });
});
