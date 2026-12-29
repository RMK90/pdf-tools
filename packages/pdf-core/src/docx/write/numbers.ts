import type { ItemNumber } from '@pdf-tools/reading';

type Style = ItemNumber['style'];

export const ABJAD = 'أبجدهوزحطيكلمنسعفصقرشتثخذضظغ';
export const ALIFBATA = 'أبتثجحخدذرزسشصضطظعغفقكلمنهوي';
const LATIN = 'abcdefghijklmnopqrstuvwxyz';

/** After the last letter, Word doubles them: z, aa, bb. */
const byLetters = (letters: string, value: number): string => {
  const [at, times] = [(value - 1) % letters.length, Math.ceil(value / letters.length)];
  return (letters[at] ?? '').repeat(times);
};

const ROMAN: readonly (readonly [number, string])[] = [
  [1000, 'm'],
  [900, 'cm'],
  [500, 'd'],
  [400, 'cd'],
  [100, 'c'],
  [90, 'xc'],
  [50, 'l'],
  [40, 'xl'],
  [10, 'x'],
  [9, 'ix'],
  [5, 'v'],
  [4, 'iv'],
  [1, 'i'],
];
function roman(value: number): string {
  let [left, text] = [value, ''];
  for (const [size, letters] of ROMAN) for (; left >= size; left -= size) text += letters;
  return text;
}

/** The number as it is written, in the letters of its style. */
export function written(style: Style, value: number): string {
  if (value < 1 || !Number.isInteger(value)) return value === 0 && style === 'decimal' ? '0' : '';
  switch (style) {
    case 'decimal':
    case 'arabic-indic':
      return String(value);
    case 'a':
      return byLetters(LATIN, value);
    case 'A':
      return byLetters(LATIN, value).toUpperCase();
    case 'i':
      return roman(value);
    case 'I':
      return roman(value).toUpperCase();
    case 'abjad':
      return byLetters(ABJAD, value);
    case 'alifbata':
      return byLetters(ALIFBATA, value);
  }
}

/** What Word calls it. It has no format for ١ ٢ ٣, see docs/tools/docx.md. */
export const FORMATS: Readonly<Record<Style, string>> = {
  decimal: 'decimal',
  'arabic-indic': 'decimal',
  a: 'lowerLetter',
  A: 'upperLetter',
  i: 'lowerRoman',
  I: 'upperRoman',
  abjad: 'arabicAbjad',
  alifbata: 'arabicAlpha',
};

/** Digits of every script as 0 to 9, and the ways in which a letter of a list is written as one. */
export const plainNumber = (text: string): string =>
  text
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/\p{M}|\p{Cf}|\u0640/gu, '')
    .replace(/[اآإ]/g, 'أ')
    .replace(/[ىی]/g, 'ي')
    .replaceAll('ک', 'ك')
    .replace(/[ھہةە]/g, 'ه');
