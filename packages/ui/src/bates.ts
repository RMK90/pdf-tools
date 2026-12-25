import { inDigits } from './digits.ts';
import type { OptionValues } from './model.ts';

/** One sequence of numbers over the pages of several files (docs/tools/stamps.md). */

/** The number of a page as it is written: with text around it and zeros in front. */
export function batesNumber(options: OptionValues, number: number): string {
  const padded = String(number).padStart(Number(options['length']), '0');
  const digits = options['digits'] === 'arabic' ? 'arabic' : 'western';
  return `${String(options['prefix'])}${inDigits(padded, digits)}${String(options['suffix'])}`.trim();
}

/** The number of the first page of each file. Undefined after a file whose pages are not known yet. */
export function batesFirsts(
  start: number,
  pages: readonly (number | undefined)[],
): (number | undefined)[] {
  let next: number | undefined = start;
  return pages.map((count) => {
    const first = next;
    next = first === undefined || count === undefined ? undefined : first + count;
    return first;
  });
}
