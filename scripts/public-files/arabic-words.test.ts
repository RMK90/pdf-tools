import { expect, test } from 'vitest';
import { numbersIn, rightNumbers, rightWords, wordsIn } from './arabic-words.ts';

test('a number is counted with the signs that belong to it', () => {
  expect(numbersIn('الوثيقة ج75/10 وم ت150/2022/سجلات/1 بنسبة 7,5% في 2021–2030')).toEqual([
    '75/10',
    '150/2022/',
    '/1',
    '7,5%',
    '2021-2030',
  ]);
});

test('a sign alone counts too, and any dash is one', () => {
  expect(numbersIn('خطوة إبداعية - شيء — ٪')).toEqual(['-', '-', '%']);
});

test('digits stay what they are, and points at the end of a sentence are no part', () => {
  expect(numbersIn('سنة ١٩٤٦، و3. و1,250.75.')).toEqual(['١٩٤٦', '3', '1,250.75']);
});

test('numbers that were turned round are wrong', () => {
  expect(rightNumbers(numbersIn('ج75/10 في 2021-2030'), 'ج10/75 في 2021-2030')).toEqual({
    right: 1,
    missing: ['75/10'],
  });
  expect(rightWords(wordsIn('ج 75 10'), 'ج 10 75').right).toBe(3);
});
