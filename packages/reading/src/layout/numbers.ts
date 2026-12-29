import type { Cluster } from '../clusters.ts';
import type { Part } from '../lines.ts';
import { inReadingOrder, type OrderedPart } from '../order.ts';
import { kindOf } from '../script.ts';

/** A letter of a number that stands on the page as it is typed, also in an Arabic line. */
interface NumberLetter extends Cluster {
  readonly isInNumber?: true;
}
export const isInNumber = (cluster: NumberLetter): boolean => cluster.isInNumber === true;

/**
 * Numbers with a sign or with parts, as they are seen from the left: "8%", "1 625.1", "-2.8". Beside Arabic
 * letters the sign goes to the other side. In a cell without letters it does so in some programs only, so the
 * page is asked. "5-" is left as it was, since numbers of rows are written like that. Some files write the
 * comma of a number as the low quotation mark, which parts it.
 */
const POINT = '[.,٫٬\u201A]';
const DIGITS = String.raw`\p{Nd}+(?:${POINT}\p{Nd}+)`;
const THOUSANDS = String.raw`\p{Nd}{1,3}(?: \p{Nd}{3})+(?:${POINT}\p{Nd}+)*(?!${POINT}?\p{Nd})`;
const SIGN = '[-+−–]';
const SEEN = new RegExp(
  String.raw`(?<![\p{Nd}%٪.,٫٬\u201A])(?:${SIGN}?(?:${THOUSANDS}|${DIGITS}*) ?[%٪]|${SIGN}?${THOUSANDS}|${SIGN}${DIGITS}+|\p{Nd}+\u201A\p{Nd}+)`,
  'gu',
);

/** The order in which a part of a line is read, where a cell can hold a number alone. */
export function partInOrder(part: Part, isRtl: boolean): OrderedPart {
  const kinds = part.map(({ text }) => kindOf(text));
  if (!isRtl || !kinds.includes('number') || kinds.some((kind) => kind === 'ltr' || kind === 'rtl'))
    return inReadingOrder(part, isRtl);
  const starts: number[] = [];
  let text = '';
  for (const one of part) {
    starts.push(text.length);
    text += one.text;
  }
  const line: Cluster[] = [];
  let to = part.length;
  const between = (from: number) => inReadingOrder(part.slice(from, to), isRtl).line;
  for (const found of [...text.matchAll(SEEN)].reverse()) {
    const from = starts.findIndex((start) => start >= found.index);
    const end = starts.findIndex((start) => start >= found.index + found[0].length);
    line.push(...between(end < 0 ? part.length : end));
    line.push(
      ...part
        .slice(from, end < 0 ? part.length : end)
        .map((one): NumberLetter => ({ ...one, isInNumber: true })),
    );
    to = from;
  }
  line.push(...between(0));
  return { line, isRtl };
}
