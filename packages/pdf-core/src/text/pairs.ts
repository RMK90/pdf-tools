/**
 * Unicode has one sign for most pairs of Arabic letters that a font draws as one: لا is U+FEFB. The table
 * of a font that names the sign instead of the two letters leaves PDFium nothing to turn round, and other
 * readers take it apart by themselves. See docs/studies/arabic-text.md, rule 3.
 */
const signs = new Map<string, string>();
for (let code = 0xfbea; code <= 0xfefc; code++) {
  const sign = String.fromCharCode(code);
  const letters = sign.normalize('NFKC');
  // The first sign of a pair is the one that stands alone.
  if (Array.from(letters).length > 1 && !letters.includes(' ') && !signs.has(letters))
    signs.set(letters, sign);
}

/** The one sign for these letters, or the letters themselves where Unicode has none. */
export const asOneSign = (letters: string): string => signs.get(letters) ?? letters;
