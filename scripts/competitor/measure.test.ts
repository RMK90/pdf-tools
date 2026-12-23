import { expect, test } from 'vitest';
import { documents, truthOf } from './documents.ts';
import { drawDocument } from './draw.ts';
import { measureCompression, measureText } from './measure.ts';

const truthFor = (id: string) => {
  const found = documents.find((document) => document.id === id);
  if (found === undefined) throw new Error(id);
  return truthOf(found);
};
const invoice = truthFor('ar-digital-02');
const columns = truthFor('ar-digital-07');
const score = (truth: string, ...readings: string[]) => measureText(truth, readings).score;
const reverseWords = (line: string) => line.split(' ').reverse().join(' ');

test('good: the same text scores 3, however its lines break', () => {
  expect(score(invoice, invoice)).toBe(3);
  expect(score(invoice, invoice.replaceAll(' ', '\n'))).toBe(3);
});

test('good: other forms of the same letters and digits are no mistakes', () => {
  const easternDigits = invoice.replace(/\d/g, (digit) =>
    String.fromCharCode(0x660 + Number(digit)),
  );
  expect(score(invoice, easternDigits)).toBe(3);
  expect(score('الآن لا', '\uFE8D\uFEF5\uFEE5 \uFEFB')).toBe(3);
  expect(score('سلام', 'ســـلام')).toBe(3);
});

test('good: the best way to read a result counts', () => {
  expect(score(invoice, 'x', invoice)).toBe(3);
});

test('flawed: a few wrong letters score 2', () => {
  expect(score(invoice, invoice.replaceAll('ة', 'ه').replaceAll('أ', 'ا'))).toBe(2);
});

test('flawed: one wrong number keeps a perfect text from scoring 3', () => {
  expect(score(invoice, invoice.replace('1,250.75', '1,260.75'))).toBe(2);
});

test('broken: reversed numbers score 1, although nearly every letter is right', () => {
  const reversed = invoice.replace(/\d[\d.,/:]*\d/g, (number) =>
    Array.from(number).reverse().join(''),
  );
  const result = measureText(invoice, [reversed]);
  expect(result.characterErrorRate).toBeLessThan(0.2);
  expect(result.score).toBe(1);
});

test('broken: right words in the wrong order score 1', () => {
  expect(score(invoice, invoice.split('\n').map(reverseWords).join('\n'))).toBe(1);
  // Two columns read straight across.
  const words = columns.split(/\s+/);
  const half = Math.ceil(words.length / 2);
  const across = words.slice(0, half).flatMap((word, index) => [word, words[half + index] ?? '']);
  expect(score(columns, across.join(' '))).toBe(1);
});

test('unusable: nothing, other text, or every word turned around scores 0', () => {
  expect(score(invoice, '')).toBe(0);
  expect(score(invoice, 'Lorem ipsum dolor sit amet '.repeat(10))).toBe(0);
  expect(score(invoice, Array.from(invoice).reverse().join(''))).toBe(0);
});

const digital = drawDocument(documents[0] ?? never());
const scan = drawDocument(documents.find(({ scan }) => scan !== undefined) ?? never());
function never(): never {
  throw new Error('no document');
}

test('compression scores 3 when everything is there and the file is smaller', () => {
  const smaller = digital.slice();
  expect(
    measureCompression(new Uint8Array([...digital, ...new Uint8Array(20_000)]), smaller),
  ).toMatchObject({
    score: 3,
    pages: { before: 1, after: 1 },
  });
});

test('compression scores 2 when the file did not get smaller', () => {
  expect(measureCompression(digital, digital).score).toBe(2);
  expect(measureCompression(scan, scan).score).toBe(2);
});

test('compression scores 0 when the text or the pages are gone', () => {
  // The scan has no text at all, as when a site turns pages into pictures.
  expect(
    measureCompression(new Uint8Array([...digital, ...new Uint8Array(2_000_000)]), scan),
  ).toMatchObject({
    score: 0,
    textKept: 0,
  });
});
