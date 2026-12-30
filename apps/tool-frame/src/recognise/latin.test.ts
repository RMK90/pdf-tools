import { describe, expect, test } from 'vitest';
import type { SeeDigits } from './digits.ts';
import { withLatinWords, type ReadLatin } from './latin.ts';
import type { Grey } from './picture.ts';
import type { RawLine, RawWord } from './tesseract.ts';

const page = (picture: Grey = blank()) => ({ picture, slant: 0 });
const blank = (): Grey => ({
  width: 400,
  height: 100,
  dots: new Uint8Array(400 * 100).fill(255),
});
const word = (text: string, x0: number, x1: number, confidence = 50): RawWord => ({
  text,
  confidence,
  bbox: { x0, y0: 40, x1, y1: 60 },
});
const line = (words: RawLine['words']): RawLine => ({
  isLtr: false,
  baseline: { x0: 0, y0: 58, x1: 400, y1: 58 },
  words,
});
/** What the data with Latin letters says, as "text confidence" from the left. */
const says =
  (...words: readonly string[]): ReadLatin =>
  () =>
    words.map((one, at) => {
      const [text = '', confidence] = one.split(' ');
      return word(text, 10 + 50 * at, 50 + 50 * at, Number(confidence));
    });
const sees =
  (signs: string): SeeDigits =>
  () =>
    Array.from(signs, (sign, at) => ({ sign, sure: 1, at: at / signs.length }));

const read = (
  words: readonly RawWord[],
  latin: ReadLatin,
  digits: string,
  settled: readonly RawWord[] = [],
  picture?: Grey,
) =>
  withLatinWords([line(words)], page(picture), { read: latin, see: sees(digits) }, (one) =>
    settled.includes(one),
  ).map((one) => one.words.map(({ text }) => text));

const book = word('كتاب', 300, 380, 95);

describe('withLatinWords', () => {
  test.each([
    ['17103028', 'Finance 95', 'x', 'Finance'],
    ['001717-19', 'COVID-19 91', 'x-19', 'COVID-19'],
    ['276/4', 'A76/4 90', 'x76/4', 'A76/4'],
    ['16ح', 'F16 89', 'x16', 'F16'],
    // Unsure, but nothing speaks for the number.
    ['0010', 'Koha 45', 'x', 'Koha'],
  ])('%s in an Arabic line is the word that it stands for', (first, second, digits, wanted) => {
    expect(read([book, word(first, 200, 260)], says(second), digits)).toEqual([['كتاب', wanted]]);
  });

  test.each([
    // The other data takes a number for letters in turn.
    ['50', 'so 96', '50'],
    ['2)', 'Q 91', '(2'],
    ['ب35', 'ss 74', '35x'],
    ['2019.', '2019 88', '.2019'],
    // Old print draws a 1 like an I.
    ['11,2', 'II,2 90', '2'],
  ])('%s stays, since the reader of digits sees it too', (first, second, digits) => {
    const words = [book, word(first, 200, 260, 90)];
    expect(read(words, says(second), digits)).toEqual([['كتاب', first]]);
  });

  test('numbers side by side are not dropped for a letter or two that are unsure', () => {
    const words = [book, word('74', 260, 280), word('-', 252, 257), word('116', 215, 248)];
    expect(read(words, says('nw 40'), '7')).toEqual([['كتاب', '74', '-', '116']]);
  });

  test('digits that nobody else sees are taken out of a word of letters', () => {
    expect(read([book, word('هد5', 200, 260, 10)], says('Sa 20'), 'x')).toEqual([['كتاب', 'هد']]);
  });

  test('Arabic words that the engine is sure of are not read again', () => {
    const latin: ReadLatin = () => {
      throw new Error('Read again');
    };
    expect(read([book], latin, '')).toEqual([['كتاب']]);
  });

  test('two words side by side stand in the order they are read', () => {
    const words = [word('8801', 200, 260), word('207010', 120, 195)];
    expect(read([book, ...words], says('Islamic 96', 'Bank 96'), 'x')).toEqual([
      ['كتاب', 'Islamic', 'Bank'],
    ]);
  });

  test('a number after a Latin word is read after it, in the digits of that word', () => {
    const number = word('١١', 262, 280);
    const words = [book, number, word('110005', 160, 255)];
    expect(read(words, says('Windows 96', '11 96'), 'x11', [number])).toEqual([
      ['كتاب', 'Windows', '11'],
    ]);
  });

  test('a comma beside a Latin word is one, and no quotation mark', () => {
    expect(read([book, word('17103028؛', 200, 260)], says('«Finance 95'), ',x')).toEqual([
      ['كتاب', 'Finance؛'],
    ]);
  });

  test('a percent sign that was taken for digits is one again', () => {
    expect(read([book, word('12.596', 200, 260)], says('12,5% 57'), '%12.5')).toEqual([
      ['كتاب', '12.5%'],
    ]);
  });

  test('a number in ٠ to ٩ is a word when it has too much ink for its digits', () => {
    const settled = word('٥', 200, 260, 95);
    const ink = blank();
    for (let y = 44; y < 58; y++) ink.dots.fill(0, y * 400 + 200, y * 400 + 260);
    expect(read([book, settled], says('Word 78'), '٥', [settled], ink)).toEqual([['كتاب', 'Word']]);
    expect(read([book, settled], says('Word 78'), '٥', [settled])).toEqual([['كتاب', '٥']]);
  });
});
