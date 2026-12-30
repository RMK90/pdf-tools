import { describe, expect, test } from 'vitest';
import { withEasternNumbers, type SeeDigits } from './digits.ts';
import type { Cut } from './numbers.ts';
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
    // Two years with a faint dash between them. Eight other digits are one number.
    ['١٩٩٣x١٩٩٢', '١٩٩٣-١٩٩٢'],
    ['١٩٩٣١٩٩٢', '١٩٩٣-١٩٩٢'],
    ['١٩٩٢١٩٩٣', '١٩٩٢١٩٩٣'],
    ['١٤٤٣٥٠٠٠', '١٤٤٣٥٠٠٠'],
    ['٢٠٢٥-٢٠٢٤', '٢٠٢٥-٢٠٢٤'],
    // Old print has the letter ر for the point, which is seen as a letter.
    ['٠x٧٥', '٠٫٧٥'],
    ['%٠x٥', '٠٫٥٪'],
  ])('%s as it is seen becomes %s', (seen, typed) => {
    expect(read([word('7٠77', 200, 260)], sees(seen))).toEqual([[typed]]);
  });

  test('what the engine makes of a percent sign and of the ر in a number is no word', () => {
    expect(read([word(')رز15', 200, 260)], sees('%١٥'))).toEqual([['١٥٪']]);
    expect(read([word('؟لار؟23', 200, 260)], sees('٠x٣٢'))).toEqual([['٠٫٣٢']]);
    // With a letter beside it nobody knows which one is the ر.
    expect(read([word('ودر5', 200, 260)], sees('٠x٥x'))).toEqual([['ودر5']]);
  });
  test('a percent sign that stands by itself is one beside a number', () => {
    const words = [word('75', 240, 280), word('//', 215, 235)];
    expect(read(words, sees('% ٧٥'))).toEqual([['٧٥', '٪']]);
    expect(read([words[0] ?? word('', 0, 0), word('/ز', 215, 235)], sees('% ٧٥'))).toEqual([
      ['٧٥', '٪'],
    ]);
    expect(read([word('N', 240, 280, 30), word('/', 215, 235)], sees('% ١٠'))).toEqual([
      ['١٠', '٪'],
    ]);
    // Beside a word it stays what the engine made of it.
    expect(read([word('//', 215, 235)], sees('% x'))).toEqual([['//']]);
  });

  test('a letter after a lone ٠ is the ر of old print, and then between other digits too', () => {
    const seen = ['٠x٣٠', '٠x٦٠', '٢x٧٥', '٠٥٥'];
    const lines = (all: readonly string[]) =>
      all.map((_, at) => line([word(`7${String(at)}77`, 100 * at, 100 * at + 60)]));
    const all = (signs: readonly string[]) => {
      const see: SeeDigits = (cut, facts) =>
        sees(signs[Math.round((cut as Cut).left / 100)] ?? '')(cut, facts);
      return withEasternNumbers(lines(signs), page, see).map(({ words }) => words[0]?.text);
    };
    expect(all(seen)).toEqual(['٠٫٣٠', '٠٫٦٠', '٢٫٧٥', '٠٫٥٥']);
    // On a page without such numbers nobody knows what the letter is.
    expect(all(['٢x٧٥', '٠٥٥'])).toEqual(['7077', '٠٥٥']);
  });

  test('digits that both kinds share go with the others', () => {
    expect(read([word('77', 200, 260)], sees('1٩٥9'))).toEqual([['١٩٥٩']]);
  });
  test('beside the three digits that Persian draws its own way, the others are Persian too', () => {
    expect(read([word('77', 200, 260)], sees('١٣۶۵'))).toEqual([['۱۳۶۵']]);
  });
  test.each(['2019', '19', '', '-', '٢x٣', '٢..٣', '٠x', '٠x٣x٤', '%'])(
    '"%s" is no number in ٠ to ٩',
    (seen) => {
      expect(read([word('7٠77', 200, 260)], sees(seen))).toEqual([['7٠77']]);
    },
  );
  test('an unsure look changes nothing', () => {
    expect(read([word('7٠77', 200, 260)], sees('٢٠٢٣', 0.3))).toEqual([['7٠77']]);
  });

  test('a word of letters is looked at only when the engine doubts it, and changes only for a sure look', () => {
    const words = [word('كتاب', 300, 380, 95), word('لا', 200, 260, 60)];
    expect(read(words, sees('١٤', 0.95))).toEqual([['كتاب', '١٤']]);
    expect(read(words, sees('١٤', 0.8))).toEqual([['كتاب', 'لا']]);
  });
  test('a word of letters does not become a number of fewer digits', () => {
    expect(read([word('مرئة', 200, 260, 60)], sees('٩'))).toEqual([['مرئة']]);
    expect(read([word('سطس', 200, 260, 60)], sees('٢٦٥,٢٩٥'))).toEqual([['٢٦٥٬٢٩٥']]);
    expect(read([word('14', 200, 260, 60)], sees('١'))).toEqual([['14']]);
  });
  test('a small ٠ that looks like a full stop is known by its place', () => {
    // A full stop stands at the left of a number.
    expect(read([word('8؛', 200, 260)], sees('%٨.'))).toEqual([['٨٠٪']]);
    expect(read([word('7٠77', 200, 260)], sees('٢.٢٥', 0.7))).toEqual([['٢٠٢٥']]);
    expect(read([word('7٠77', 200, 260)], sees('٤٨٠.٠', 0.7))).toEqual([['٤٨٠٠٠']]);
    expect(read([word('7٠77', 200, 260)], sees('٢.٢٥', 0.95))).toEqual([['٢.٢٥']]);
  });
  test('a space that is not sure is none between digits', () => {
    expect(read([word('7٠77', 200, 260)], sees('٢ ٠٢٥', 0.6))).toEqual([['٢٠٢٥']]);
  });
  test('letters beside a number stay as the engine read them', () => {
    expect(read([word('و7٠١9', 200, 260)], sees('٢٠١٩x'))).toEqual([['و٢٠١٩']]);
    expect(read([word('7٠77م', 200, 260)], sees('x٢٠٢٣'))).toEqual([['٢٠٢٣م']]);
    // The engine saw no letter there, so nobody knows which.
    expect(read([word('7٠١9', 200, 260)], sees('٢٠١٩x'))).toEqual([['7٠١9']]);
  });
  test('ink that takes up more room than a digit is a word', () => {
    const dots = new Uint8Array(400 * 100).fill(255);
    for (let y = 42; y < 56; y++) dots.fill(0, y * 400 + 200, y * 400 + 260);
    const full = { picture: { width: 400, height: 100, dots }, slant: 0 };
    const seen = (signs: string) =>
      withEasternNumbers([line([word('157010', 200, 260)])], full, sees(signs)).map((one) =>
        one.words.map(({ text }) => text),
      );
    expect(seen('٥')).toEqual([['157010']]);
    expect(seen('٢٠١٤')).toEqual([['٢٠١٤']]);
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
  test('a word beside a number stays a word of its own', () => {
    const words = [word('منها', 200, 260, 60), word('5,4', 140, 195)];
    expect(read(words, sees('٥,٤x'))).toEqual([['منها', '٥٫٤']]);
  });
  test('words that are looked at together stay in the order they are read', () => {
    const words = [word('75', 240, 300), word('ك', 200, 230, 60)];
    expect(read(words, sees('x ٢٣٤'))).toEqual([['٢٣٤', 'ك']]);
  });
  test('one digit that touches a word was a letter of it', () => {
    const words = [word('الأثر', 200, 300, 95), word('!', 302, 306)];
    expect(read(words, sees('.١'))).toEqual([['الأثر', '!']]);
    const dots = new Uint8Array(400 * 100).fill(255);
    for (let y = 42; y < 56; y++) dots.fill(0, y * 400 + 303, y * 400 + 312);
    const left = { picture: { width: 400, height: 100, dots }, slant: 0 };
    expect(withEasternNumbers([line(words.slice(0, 1))], left, sees('٩'))[0]?.words).toHaveLength(
      1,
    );
  });
  test('a full stop alone is no ٠, and a rule no ١', () => {
    expect(read([word('•', 200, 210)], sees('٠'))).toEqual([['•']]);
    expect(read([word('|', 200, 210)], sees('١'))).toEqual([['|']]);
    expect(read([word('.....', 100, 300)], sees('٠.٠٠٠.٠'))).toEqual([['.....']]);
  });
  test('0 looks like ٥, so where the engine is sure of 10 it stays', () => {
    expect(read([word('10', 200, 260, 95)], sees('١٥'))).toEqual([['10']]);
    expect(read([word('10', 200, 260, 40)], sees('١٥'))).toEqual([['١٥']]);
  });
  test('the end of a word before "-19" is no ٠', () => {
    expect(read([word('19-', 200, 260)], sees('١٩-٠'))).toEqual([['19-']]);
    expect(read([word('4-0', 200, 260)], sees('٤-٠'))).toEqual([['٤-٠']]);
  });
  test('where the page writes 0 to 9, only a sure number of several digits is one in ٠ to ٩', () => {
    const others = [
      word('2025', 340, 390, 95),
      word('كتاب', 270, 330, 95),
      word('345', 210, 260, 95),
    ];
    const last = (words: RawLine['words'], signs: string) => {
      const views = [...words.filter(({ text }) => /\d/.test(text)).map(() => ''), signs];
      return read([...words, word('77', 100, 140)], (...of) => sees(views.shift() ?? '')(...of))
        .flat()
        .at(-1);
    };
    expect(last(others, '٤')).toBe('77');
    expect(last(others, '٢٤')).toBe('٢٤');
    expect(last(others.slice(1, 2), '٤')).toBe('٤');
  });
  test('where the page writes ٠ to ٩, 1 and 9 are of them', () => {
    const words = [word('77', 340, 390), word('88', 200, 260), word('8', 100, 120)];
    const views = ['٢٣', '٣٤', '9'];
    const see: SeeDigits = (...of) => sees(views.shift() ?? '')(...of);
    expect(read(words, see)).toEqual([['٢٣', '٣٤', '٩']]);
    expect(read(words.slice(2), sees('9'))).toEqual([['8']]);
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
