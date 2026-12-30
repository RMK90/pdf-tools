import { describe, expect, test } from 'vitest';
import type { Grey } from './picture.ts';
import { cutOut, typedNumber, withNumbersReadAgain, type ReadNumber } from './numbers.ts';
import type { RawLine } from './tesseract.ts';

describe('typedNumber', () => {
  test.each([
    ['2030', '2030'],
    ['.2030', '2030.'],
    ['%12.5', '12.5%'],
    ['12.5%', '12.5%'],
    [',12.5%', '12.5%,'],
    ['(4', '4)'],
    ['(3-2-2)', '(3-2-2)'],
    ['15/01/2025', '15/01/2025'],
    [':3,482', '3,482:'],
  ])('%s as it is seen between Arabic words is typed as %s', (seen, typed) => {
    expect(typedNumber(seen)).toBe(typed);
  });
  test.each(['', '.', '%', '1 2', '1..2', '12-', 'x1'])('"%s" is not taken', (seen) => {
    expect(typedNumber(seen)).toBeUndefined();
  });
});

/** White paper with black boxes on it. */
const paper = (boxes: readonly (readonly number[])[]): Grey => {
  const dots = new Uint8Array(400 * 100).fill(255);
  for (const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] of boxes)
    for (let y = y0; y < y1; y++) dots.fill(0, y * 400 + x0, y * 400 + x1);
  return { width: 400, height: 100, dots };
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
const textsOf = (lines: readonly RawLine[]) =>
  lines.map(({ words }) => words.map(({ text }) => text));

describe('withNumbersReadAgain', () => {
  const page = { picture: paper([]), slant: 0 };
  const says =
    (text: string, confidence: number): ReadNumber =>
    () => ({ text, confidence });

  test('a number in an Arabic line becomes what the second reading is sure of', () => {
    const lines = [line([word('كتاب', 300, 380), word('0.', 200, 260)])];
    expect(textsOf(withNumbersReadAgain(lines, page, says('.2030', 92)))).toEqual([
      ['كتاب', '2030.'],
    ]);
  });
  test('words with letters, and lines that run from the left, stay as they were', () => {
    const lines = [line([word('و2030', 200, 260)]), line([word('0.', 200, 260)], true)];
    expect(withNumbersReadAgain(lines, page, says('.2030', 92))).toEqual(lines);
  });
  test('an unsure reading changes nothing', () => {
    const lines = [line([word('0.', 200, 260)])];
    expect(withNumbersReadAgain(lines, page, says('.2030', 40))).toEqual(lines);
  });
  test('of a number with a point the first reading often has the last digit alone', () => {
    // Beside two numbers that it is sure of.
    const read = (first: string, second: string, sure: number) => {
      const views = [says('12', 95), says('13', 95), says(second, sure)];
      const again: ReadNumber = (picture) => (views.shift() ?? says('', 0))(picture);
      const words = [word('12', 300, 340), word('13', 250, 290), word(first, 100, 160)];
      return textsOf(withNumbersReadAgain([line(words)], page, again)).map((own) => own.slice(2));
    };
    expect(read('5', '4.3125', 59)).toEqual([['4.3125']]);
    expect(read('45', '4,125', 42)).toEqual([['4,125']]);
    expect(read('5', '4.3125', 30)).toEqual([['5']]);
    // Another number, and one without a point.
    expect(read('7', '4.3125', 59)).toEqual([['7']]);
    expect(read('5', '4125', 59)).toEqual([['5']]);
  });
  describe('beside numbers that tell how wide a digit is', () => {
    /** Four numbers of the page with 10 dots to a digit, then one of so many dots. */
    const read = (first: string, wide: number, second: string, sure: number) => {
      const views = [
        ...['12', '13', '1974', '26'].map((text) => says(text, 95)),
        says(second, sure),
      ];
      const again: ReadNumber = (picture) => (views.shift() ?? says('', 0))(picture);
      const words = [
        word('12', 370, 390),
        word('13', 340, 360),
        word('1974', 290, 330),
        word('26', 260, 280),
        word(first, 100, 100 + wide),
      ];
      return textsOf(withNumbersReadAgain([line(words)], page, again))[0]?.slice(4);
    };
    test('one that has lost most of its digits is left out, unless they are found', () => {
      expect(read('5', 45, '44375', 24)).toEqual([]);
      expect(read('7', 20, '', 0)).toEqual([]);
      expect(read('5', 45, '4.375', 45)).toEqual(['4.375']);
      expect(read('70', 40, '1970', 42)).toEqual(['1970']);
      // The number is as wide as it should be, or a little wider.
      expect(read('5', 12, '', 0)).toEqual(['5']);
      expect(read('45', 32, '', 0)).toEqual(['45']);
      // A colon stands apart from its number: "2 :".
      expect(read('2:', 30, '', 0)).toEqual(['2:']);
    });
    test('a digit too many goes, if the shorter number fits its width', () => {
      expect(read('1126', 30, '116', 77)).toEqual(['116']);
      expect(read('1126', 40, '116', 77)).toEqual(['1126']);
      expect(read('1126', 30, '116', 65)).toEqual(['1126']);
      expect(read('1415', 34, '415', 96)).toEqual(['1415']);
      // A 1 is narrow by itself.
      expect(read('116', 24, '16', 96)).toEqual(['116']);
    });
  });
  test('where a page has commas in its numbers, two dots in one were a comma', () => {
    const numbers = ['12,2', '13,7', '4,50'].map((text, at) => word(text, 100 * at, 100 * at + 60));
    const read = (last: string) =>
      textsOf(
        withNumbersReadAgain([line([...numbers, word(last, 330, 390)])], page, says('', 90)),
      )[0]?.at(-1);
    expect(read('5:75')).toBe('5,75');
    expect(read('5:5')).toBe('5,5');
    expect(read('5:30')).toBe('5:30');
    expect(read('1:75')).toBe('1:75');
    expect(
      textsOf(withNumbersReadAgain([line([word('5:75', 0, 60)])], page, says('', 90))),
    ).toEqual([['5:75']]);
  });
  test.each([
    ['15/01/2025', '5/01/2025'],
    ['2.6', '26'],
    ['2025', '2025'],
  ])('%s does not become %s, which has nothing new', (first, second) => {
    const lines = [line([word(first, 200, 260)])];
    expect(withNumbersReadAgain(lines, page, says(second, 95))).toEqual(lines);
  });
  test.each([
    ['368', '36.8', '36.8'],
    ['1395', '1.395', '1.395'],
  ])('%s has lost the point that the second reading sees in %s', (first, second, typed) => {
    const lines = [line([word(first, 200, 260, 93)])];
    expect(textsOf(withNumbersReadAgain(lines, page, says(second, 90)))).toEqual([[typed]]);
    expect(withNumbersReadAgain(lines, page, says(second, 50))).toEqual(lines);
  });
  test('a percent sign that was taken for digits is one again', () => {
    const lines = [line([word('9612.5', 200, 260)])];
    expect(textsOf(withNumbersReadAgain(lines, page, says('%12.5', 90)))).toEqual([['12.5%']]);
  });
  test('a number that is settled is not read again, and does not count as unsure', () => {
    const settled = word('٢٠٢٣', 300, 380);
    const lines = [line([settled, word('0.', 100, 160)])];
    const read: ReadNumber = () => ({ text: '.2030', confidence: 95 });
    expect(textsOf(withNumbersReadAgain(lines, page, read, (one) => one === settled))).toEqual([
      ['٢٠٢٣', '2030.'],
    ]);
  });
  test('a page of digits that the second reading does not know is left alone', () => {
    const lines = [line([word('7٠77', 300, 380), word('77', 200, 260), word('0.', 100, 160)])];
    const answers = [30, 10, 95];
    const read: ReadNumber = () => ({ text: '4', confidence: answers.shift() ?? 0 });
    expect(withNumbersReadAgain(lines, page, read)).toEqual(lines);
  });
});

describe('cutOut', () => {
  /** How wide the ink is, and whether paper is around it. */
  const inkOf = ({ width, height, dots }: Grey) => {
    const columns = Array.from({ length: width }, (_, x) =>
      Array.from({ length: height }, (_, y) => dots[y * width + x] ?? 255).some((dot) => dot < 140),
    );
    return { ink: columns.filter(Boolean).length, isFree: !columns[0] && !columns.at(-1) };
  };
  test('takes the digit beside the box with it, but no other word', () => {
    // A number of three digits, of which the box holds two, and a word at its left.
    const picture = paper([
      [100, 42, 130, 58],
      [150, 42, 160, 58],
      [164, 42, 174, 58],
      [178, 42, 188, 58],
    ]);
    const others = [[100, 40, 130, 60]] as const;
    const cut = cutOut(picture, 0, [164, 40, 188, 60], others);
    expect(inkOf(cut)).toEqual({ ink: 30, isFree: true });
  });
  test('a crooked page is cut along its lines', () => {
    const level = [250, 40, 290, 60] as const;
    const angle = (10 * Math.PI) / 180;
    const dots = new Uint8Array(400 * 100).fill(255);
    for (let y = 0; y < 100; y++)
      for (let x = 0; x < 400; x++) {
        const [across, down] = [x - 200, y - 50];
        const u = 200 + across * Math.cos(angle) + down * Math.sin(angle);
        const v = 50 + down * Math.cos(angle) - across * Math.sin(angle);
        if (u >= 250 && u < 290 && v >= 40 && v < 60) dots[y * 400 + x] = 0;
      }
    const { ink } = inkOf(cutOut({ width: 400, height: 100, dots }, 10, level, []));
    expect(Math.abs(ink - 40)).toBeLessThan(3);
  });
});
