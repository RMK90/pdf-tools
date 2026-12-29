import { plainSign, THIN_WIDTH, SIGN_WIDTH, type Sign } from './font.ts';

/** Signs that are written in one piece, from where to where on the line. */
export interface Piece {
  readonly signs: readonly Sign[];
  readonly from: number;
  readonly to: number;
}

interface Word {
  /** As it is typed. */
  readonly text: string;
  /** As it is seen from the left. */
  readonly letters: string;
  readonly left: number;
  readonly end: number;
  /** The height of the line. */
  readonly size: number;
  /** The words lean with the print. Then Firefox takes each part for a piece of text by itself. */
  readonly isLeaning: boolean;
  /** The words on its left, as they are seen, from the left. */
  readonly before: () => readonly string[];
}

/** Typed: a number with a percent sign behind it, and no letters. */
const NUMBER = String.raw`\p{Nd}+(?:[.,:/\u066B\u066C]\p{Nd}+)*`;
const OTHERS = String.raw`[^\p{L}\p{Nd}%٪]*`;
const PERCENT = new RegExp(`^${OTHERS}(${NUMBER})([%٪])${OTHERS}$`, 'u');
/** Chrome puts a space before the sign if the last digit begins further to the right. */
const MOST_DIGITS = 8;
/** Where the sign stands, and how wide it is, in shares of the first digit. */
const [PLACE, WIDTH] = [0.3, 0.2];
/** What counts of a wider digit, in heights of the line: Firefox takes a longer way back for a gap. */
const MOST = 0.3;

/**
 * A number with a percent sign in an Arabic line, written so that people find "12.5%". There the sign is
 * seen on the left of the number, and three readers undo that in three ways (docs/tools/text-layer.md,
 * "Percent signs"):
 *
 * - "pdf-to-text" goes by the place of a sign, by its middle, and expects it on the left.
 * - Chrome goes by where a piece of text begins, and within a piece by the order of the file. It leaves a
 *   number with its signs as it is, so it needs the sign behind it.
 * - Firefox goes by the order of the file, and turns the sign round if the last letter before is Arabic.
 *
 * So the sign comes first in the file, begins a hair after the number does, and has its middle before that
 * of the first digit. Where Firefox turns nothing round, it stands behind the number without a width.
 */
export function withPercent(word: Word): Piece[] | undefined {
  const { text, letters, left, end, size, isLeaning, before } = word;
  const [, number, sign] = PERCENT.exec(text) ?? [];
  if (number === undefined || sign === undefined) return undefined;
  const start = letters.indexOf(number);
  // ٠ to ٩ are Arabic by themselves, so there Firefox always turns the sign round.
  const isWestern = /[0-9۰-۹]/.test(number);
  if (start < 0 || (isLeaning && !isWestern)) return undefined;
  const isLeft = letters[start - 1] === sign;
  const lead = letters.slice(0, isLeft ? start - 1 : start);
  const trail = letters.slice(start + number.length + (isLeft ? 0 : 1));

  if (isWestern && (isLeaning || !isAfterArabic(before())))
    return [
      {
        signs: [
          ...Array.from(lead + number, plainSign),
          { letter: sign, width: 'none' },
          ...Array.from(`${trail} `, plainSign),
        ],
        from: left,
        to: end,
      },
    ];

  if (number.length > MOST_DIGITS) return undefined;
  const share = (end - left) / letters.length;
  const [from, to] = [left + lead.length * share, end - trail.length * share];
  const thin = (number.length - 1) * THIN_WIDTH;
  const digit = number.length > 1 ? THIN_WIDTH : SIGN_WIDTH;
  const first = Math.min(((to - from) * digit) / (thin + SIGN_WIDTH), MOST * size);
  const at = from + first * PLACE;
  const digits = Array.from(number);
  return [
    ...(lead === '' ? [] : [{ signs: Array.from(lead, plainSign), from: left, to: from }]),
    {
      signs: [{ letter: sign, width: 'thin' }, plainSign(' ')],
      from: at,
      to: at + first * WIDTH,
    },
    {
      // Only the last one is wide, so that all of them begin near the sign.
      signs: digits.map((letter, index) => ({
        letter,
        width: index < digits.length - 1 ? 'thin' : 'usual',
      })),
      from,
      to,
    },
    ...(trail === '' ? [] : [{ signs: Array.from(`${trail} `, plainSign), from: to, to: end }]),
  ];
}

/** Then Firefox turns the sign round, by rules W2 and W5 of UAX #9, which it runs on what is seen. */
function isAfterArabic(before: readonly string[]): boolean {
  const last = before.join(' ').match(/\p{L}/gu)?.at(-1);
  return last !== undefined && /\p{Script=Arabic}/u.test(last);
}
