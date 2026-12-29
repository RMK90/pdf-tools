/** Letters, shapes and marks of Arabic, with those of Persian and other languages that write alike. */
export const isArabic = (text: string): boolean =>
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);

/**
 * Letters without their dots. Some fonts draw a letter as this shape and its dots, so the name of the
 * shape does not say which letter was meant.
 */
const BARE = new Set([0x066e, 0x066f, 0x06a1, 0x06ba]);

/** The letters that a sign of Unicode stands for, without the shape they have in a word. */
export function meaningOf(code: number): string | undefined {
  if (code < 0x20 || (code >= 0x7f && code < 0xa0) || BARE.has(code)) return undefined;
  if (code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return undefined;
  const letters = String.fromCodePoint(code).normalize('NFKC');
  // Unicode gives a vowel mark that stands alone a space to stand on.
  const own = letters.length > 1 ? letters.replace(/^ /, '') : letters;
  return saysNothing(own) ? undefined : own;
}

/** Signs that only one font knows, the sign for "unknown", control signs, and what nobody sees. */
const NOTHING =
  // eslint-disable-next-line no-control-regex -- tables of broken files hold them
  /^$|[\0-\x1F\x7F-\x9F\uFFFD\uFFFE\uFFFF\uE000-\uF8FF]|^[\xAD\u200B-\u200F\u2060\uFEFF]+$/;
export const saysNothing = (letters: string): boolean => NOTHING.test(letters);

/** Letters whose shapes differ only by dots or a hamza, or in the language that uses them. */
const alike = [
  'بتثپنيىئیٮں',
  'اأإآٱ',
  'جحخچ',
  'دذ',
  'رزژ',
  'سش',
  'صض',
  'طظ',
  'عغ',
  'فقڤڡٯ',
  'كکگ',
  'هةھہە',
  'وؤ',
  ...Array.from({ length: 10 }, (_, digit) => String.fromCharCode(0x660 + digit, 0x6f0 + digit)),
];
const shapes = new Map(alike.flatMap((group) => Array.from(group, (letter) => [letter, group])));
const shapeOf = (letters: string) =>
  Array.from(letters, (letter) => shapes.get(letter) ?? letter).join('|');

/**
 * Whether the font draws both alike, or may. Then the program that wrote the table knew better which one
 * was typed than the font does, whose sign serves for both.
 */
export const isSameShape = (one: string, other: string): boolean =>
  shapeOf(one) === shapeOf(other) ||
  // The sign for the name of God is drawn with or without its first letter.
  (one === 'لله' && other === 'الله');
