import { expect, test } from 'vitest';
import { pairBrackets } from './brackets.ts';

const LEFT = '\u200e';
const RIGHT = '\u200f';
/** Shows the marks as < and >. */
const shown = (text: string, direction: 'ltr' | 'rtl') =>
  pairBrackets(text, direction).replaceAll(LEFT, '>').replaceAll(RIGHT, '<');

test.each([
  // Latin before and inside: the pair belongs to it.
  ['باستخدام Chrome (12)', 'rtl', 'باستخدام Chrome >(>12>)>'],
  ['ملف PDF [new] الآن', 'rtl', 'ملف PDF >[>new>]> الآن'],
  // Arabic inside, or before: the pair goes with the line.
  ['Chrome (جديد)', 'rtl', 'Chrome <(<جديد<)<'],
  ['المبلغ (12)', 'rtl', 'المبلغ <(<12<)<'],
  ['المبلغ (USD)', 'rtl', 'المبلغ <(<USD<)<'],
  ['الصفحة (١٢)', 'rtl', 'الصفحة <(<١٢<)<'],
  // The same the other way around.
  ['The word مرحبا (سلام)', 'ltr', 'The word مرحبا <(<سلام<)<'],
  ['The word مرحبا (hello)', 'ltr', 'The word مرحبا >(>hello>)>'],
  ['nested مرحبا (سلام [أهلا])', 'ltr', 'nested مرحبا <(<سلام <[<أهلا<]<<)<'],
  // Nothing to decide.
  ['no brackets', 'ltr', 'no brackets'],
  ['one ( only', 'rtl', 'one ( only'],
  ['wrong ) order (', 'rtl', 'wrong ) order ('],
  ['empty ()', 'rtl', 'empty ()'],
  ['mixed (a]', 'rtl', 'mixed (a]'],
] as const)('%s in %s', (text, direction, expected) => {
  expect(shown(text, direction)).toBe(expected);
});
