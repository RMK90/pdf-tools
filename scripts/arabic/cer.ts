/** Share of characters that must be inserted, removed or replaced to get the expected text. */
export function characterErrorRate(expected: string, actual: string): number {
  const [from, to] = [Array.from(actual), Array.from(expected)];
  if (to.length === 0) return from.length === 0 ? 0 : 1;
  return editDistance(from, to) / to.length;
}

export interface ErrorCounts {
  readonly characters: number;
  readonly characterErrors: number;
  readonly words: number;
  readonly wordErrors: number;
}

/** Comparing takes time in proportion to both lengths. This is about ten seconds. */
const MAX_COMPARISONS = 5_000_000_000;

/**
 * Counts errors in extracted text. Spacing, line breaks, invisible direction marks and different
 * ways to store the same accent do not count. Gives nothing if the texts are too long to compare.
 */
export function countErrors(expected: string, actual: string): ErrorCounts | undefined {
  const [to, from] = [tidy(expected), tidy(actual)];
  const [toCharacters, fromCharacters] = [Array.from(to), Array.from(from)];
  if (toCharacters.length * fromCharacters.length > MAX_COMPARISONS) return undefined;
  const [toWords, fromWords] = [to, from].map((text) => text.split(' ').filter(Boolean)) as [
    string[],
    string[],
  ];
  return {
    characters: toCharacters.length,
    characterErrors: editDistance(fromCharacters, toCharacters),
    words: toWords.length,
    wordErrors: editDistance(fromWords, toWords),
  };
}

function tidy(text: string): string {
  return text
    .normalize('NFC')
    .replaceAll(/[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .replaceAll(/\s+/g, ' ')
    .trim();
}

/** Levenshtein distance, one row at a time. */
function editDistance(from: readonly string[], to: readonly string[]): number {
  // Numbers compare faster than strings.
  const codes = new Map<string, number>();
  const encode = (units: readonly string[]) =>
    Uint32Array.from(units, (unit) => {
      const code = codes.get(unit) ?? codes.size;
      codes.set(unit, code);
      return code;
    });
  const [source, target] = [encode(from), encode(to)];

  const row = Uint32Array.from({ length: target.length + 1 }, (_, index) => index);
  for (let line = 0; line < source.length; line++) {
    const unit = source[line];
    let diagonal = line;
    let left = line + 1;
    row[0] = left;
    for (let at = 1; at <= target.length; at++) {
      const above = row[at] ?? 0;
      left = Math.min(above + 1, left + 1, diagonal + (target[at - 1] === unit ? 0 : 1));
      diagonal = above;
      row[at] = left;
    }
  }
  return row[target.length] ?? 0;
}
