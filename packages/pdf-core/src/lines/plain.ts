/**
 * The letter that people type for one of a file. Signs that stand for two letters come apart, and spaces and
 * hyphens of every kind are the ones of the keyboard. "²" stays what it is, and is no 2.
 */
export function plainLetter(letter: string): string {
  const plain = letter
    .normalize('NFC')
    .replace(/[\uFB00-\uFB06]/g, (sign) => sign.normalize('NFKC'))
    .replace(/[\u00AD\u2010\u2011]/g, '-');
  return plain.trim() === '' && plain !== '' ? ' ' : plain;
}

/** What people typed, as a line can hold it: one space between words, and nothing that cannot be seen. */
export const plainText = (text: string): string =>
  Array.from(
    text.normalize('NFC').replace(/\p{Cf}|\p{Cc}/gu, (sign) => (sign.trim() === '' ? ' ' : '')),
  )
    .map(plainLetter)
    .join('')
    .replace(/\s+/gu, ' ')
    .trim();

/**
 * Letters that stand side by side as they are typed. Those of other scripts join, stand in another order or
 * are read from the right, and the tool does not write them yet.
 */
export const isSideBySide = (text: string): boolean =>
  !/[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/u.test(text) &&
  /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Common}\p{Script=Inherited}]*$/u.test(
    text,
  );
