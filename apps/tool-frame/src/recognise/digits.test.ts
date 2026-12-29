import { describe, expect, test } from 'vitest';
import { withEasternNumbers, type SeeDigits } from './digits.ts';
import type { Grey } from './picture.ts';
import type { RawLine } from './tesseract.ts';

const page = {
  picture: { width: 400, height: 100, dots: new Uint8Array(400 * 100).fill(255) } satisfies Grey,
  slant: 0,
};
const word = (text: string, x0: number, x1: number, confidence = 50) => ({
  text,
  confidence,
  bbox: { x0, y0: 40, x1, y1: 60 },
});
const line = (words: RawLine['words'], isLtr = false): RawLine => ({
  isLtr,
  baseline: { x0: 0, y0: 58, x1: 400, y1: 58 },
  words,
});
/** A reader that sees these signs, from the left. */
const sees =
  (signs: string, sure = 0.99): SeeDigits =>
  () =>
    Array.from(signs, (sign, at) => ({ sign, sure, at: (at + 0.5) / signs.length }));
const read = (words: RawLine['words'], see: SeeDigits) =>
  withEasternNumbers([line(words)], page, see).map(({ words: own }) => own.map(({ text }) => text));

describe('withEasternNumbers', () => {
  test.each([
    ['٢٠٢٣', '٢٠٢٣'],
    ['.٢٠٢٣', '٢٠٢٣.'],
    ['%٢٥', '٢٥٪'],
    ['(٢٠٢٣', '٢٠٢٣)'],
    ['-١٦', '١٦-'],
    [',١٩٤٦', '١٩٤٦،'],
    ['٣,٥', '٣٫٥'],
    ['٧٩٦,٢٤٣', '٧٩٦٬٢٤٣'],
    ['٠,١٢٥', '٠٫١٢٥'],
    ['١٣٥٤/٢/١', '١٣٥٤/٢/١'],
    // Seen from the left, as "numbers.ts" gives ranges. "page.ts" turns them.
    ['٢٠٢٥-٢٠٢٤', '٢٠٢٥-٢٠٢٤'],
  ])('%s as it is seen becomes %s', (seen, typed) => {
    expect(read([word('7٠77', 200, 260)], sees(seen))).toEqual([[typed]]);
  });

  test('digits that both kinds share go with the others', () => {
    expect(read([word('77', 200, 260)], sees('1٩٥9'))).toEqual([['١٩٥٩']]);
  });
  test('beside the three digits that Persian draws its own way, the others are Persian too', () => {
    expect(read([word('77', 200, 260)], sees('١٣۶۵'))).toEqual([['۱۳۶۵']]);
  });
  test.each(['2019', '19', '', '-', '٢x٣', '٢..٣'])('"%s" is no number in ٠ to ٩', (seen) => {
    expect(read([word('7٠77', 200, 260)], sees(seen))).toEqual([['7٠77']]);
  });
  test('an unsure look changes nothing', () => {
    expect(read([word('7٠77', 200, 260)], sees('٢٠٢٣', 0.4))).toEqual([['7٠77']]);
  });

  test('a word of letters is looked at only when the engine doubts it, and changes only for a sure look', () => {
    const words = [word('كتاب', 300, 380, 95), word('لا', 200, 260, 60)];
    expect(read(words, sees('١٤', 0.95))).toEqual([['كتاب', '١٤']]);
    expect(read(words, sees('١٤', 0.8))).toEqual([['كتاب', 'لا']]);
  });
  test('letters beside a number stay as the engine read them', () => {
    expect(read([word('و7٠١9', 200, 260)], sees('٢٠١٩x'))).toEqual([['و٢٠١٩']]);
    expect(read([word('7٠77م', 200, 260)], sees('x٢٠٢٣'))).toEqual([['٢٠٢٣م']]);
    // The engine saw no letter there, so nobody knows which.
    expect(read([word('7٠١9', 200, 260)], sees('٢٠١٩x'))).toEqual([['7٠١9']]);
  });
  test('Latin words stay', () => {
    expect(read([word('A4', 200, 260)], sees('٨٤'))).toEqual([['A4']]);
  });

  test('pieces that stand closer than words are one number', () => {
    const words = [word('75', 226, 260), word('٠', 215, 224)];
    expect(read(words, sees('٢٠٢٣'))).toEqual([['٢٠٢٣']]);
  });
  test('two numbers in one word are two words again, the right one first', () => {
    expect(read([word('7٠77 77', 200, 300)], sees('٢٠٢٣ ١٥'))).toEqual([['١٥', '٢٠٢٣']]);
  });
  test('print that the engine left out is looked at, and taken when it is surely a number', () => {
    const dots = new Uint8Array(400 * 100).fill(255);
    for (let y = 42; y < 56; y++) dots.fill(0, y * 400 + 340, y * 400 + 350);
    const left = { picture: { width: 400, height: 100, dots }, slant: 0 };
    const words = [word('كتاب', 200, 300, 95)];
    const seen = (sure: number) =>
      withEasternNumbers([line(words)], left, sees('-٧', sure)).map((one) =>
        one.words.map(({ text }) => text),
      );
    expect(seen(0.95)).toEqual([['٧-', 'كتاب']]);
    expect(seen(0.8)).toEqual([['كتاب']]);
    // A line of a table goes on above and below.
    for (let y = 0; y < 100; y++) dots.fill(0, y * 400 + 340, y * 400 + 343);
    expect(seen(0.95)).toEqual([['كتاب']]);
  });
  test('the dots before a page number are a word of their own', () => {
    const [own] = withEasternNumbers([line([word('.....4؛', 100, 300)])], page, sees('٤٢........'));
    expect(own?.words.map(({ text }) => text)).toEqual(['........', '٤٢']);
    expect(own?.words[1]?.bbox.x1).toBeLessThan(160);
  });
  test('a line of numbers alone runs as the text does', () => {
    const [own] = withEasternNumbers([line([word('77', 200, 260)], true)], page, sees('٢٣'));
    expect(own).toMatchObject({ isLtr: false, words: [{ text: '٢٣' }] });
  });
});
