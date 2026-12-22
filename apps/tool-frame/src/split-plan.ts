/**
 * Names a part of a split by its number, from 1, padded to the digits of the last one, so that
 * the files sort in order (D-044).
 */
export function partSuffix(index: number, count: number): string {
  const digits = String(count).length;
  return `-part-${String(index + 1).padStart(digits, '0')}.pdf`;
}

/** Names a file by the pages it has, which follow on from each other. */
export function pageSuffix(pages: readonly number[], extension = 'pdf'): string {
  const first = (pages[0] ?? 0) + 1;
  const last = (pages.at(-1) ?? 0) + 1;
  return first === last
    ? `-page-${String(first)}.${extension}`
    : `-pages-${String(first)}-${String(last)}.${extension}`;
}
