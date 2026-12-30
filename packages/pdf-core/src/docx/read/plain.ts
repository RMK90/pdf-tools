/**
 * Letters that say the same: fonts have one shape for the yeh, the kaf and the heh of several languages,
 * and our reader writes the Arabic one where a text is Arabic. Digits stay as they are.
 */
const SAME: Readonly<Record<string, string>> = {
  ی: 'ي',
  ى: 'ي',
  ک: 'ك',
  ھ: 'ه',
  ہ: 'ه',
  ە: 'ه',
};
/** Vowel marks and the sign that stretches a word are no letters. Shapes and joined letters are. */
export const plain = (text: string): string =>
  text
    .normalize('NFKC')
    .replace(/\p{M}|\p{Cf}|\u0640/gu, '')
    .replace(/[یىکھہە]/g, (letter) => SAME[letter] ?? letter)
    .replace(/[۰-۹]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 0x90));
