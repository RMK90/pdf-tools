/** Share of characters that must be inserted, removed or replaced to get the expected text. */
export function characterErrorRate(expected: string, actual: string): number {
  const [from, to] = [Array.from(actual), Array.from(expected)];
  if (to.length === 0) return from.length === 0 ? 0 : 1;

  // Levenshtein distance, one row at a time.
  let row = to.map((_, index) => index + 1);
  for (const [line, character] of from.entries()) {
    let diagonal = line;
    let left = line + 1;
    row = row.map((above, index) => {
      left = Math.min(above + 1, left + 1, diagonal + (to[index] === character ? 0 : 1));
      diagonal = above;
      return left;
    });
  }
  return (row.at(-1) ?? 0) / to.length;
}
