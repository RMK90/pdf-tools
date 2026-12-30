import type { Direction, Run } from '@pdf-tools/reading';
import { lookProperties, type Look } from './looks.ts';
import { escaped, mark, runProperties } from './xml.ts';

/** From the first letter of the other direction to its last, with what stands between inside a word or name. */
const LTR = /[\p{L}--[\p{Script=Arabic}\p{Script=Hebrew}\u0640]]/v.source;
const RTL = /[[\p{Script=Arabic}\p{Script=Hebrew}]&&\p{L}]/v.source;
const stretch = (letter: string, between: string) =>
  new RegExp(`${letter}(?:(?:${letter}|${between})*(?:${letter}|[\\p{M}\\d]))?\\p{M}*`, 'gv');
const LTR_IN_RTL = stretch(LTR, String.raw`[\p{M}\d\s\-@._\/:&'’+]`);
const RTL_IN_LTR = stretch(RTL, String.raw`[\p{M}\u0640\s،؛؟]`);

/**
 * A date or a fraction. In a run that is marked right to left, Word turns its parts round at the slash and
 * shows 15/06/2026 as 2026/06/15 (seen in Word, S41). Unicode does not, and nor does the page.
 */
const WITH_SLASH = String.raw`\p{Nd}+(?:[.,٫٬]\p{Nd}+)*(?:\/\p{Nd}+(?:[.,٫٬]\p{Nd}+)*)+`;
const IN_RTL = new RegExp(`${LTR_IN_RTL.source}|(?<slash>${WITH_SLASH})`, 'gv');

export interface Piece {
  readonly run: Run;
  readonly text: string;
  readonly direction: Direction;
  /** A number stands in its text as one more word of it: what is beside it does not take its direction. */
  readonly isNumber?: boolean;
}

/** A run of Word has one direction. One of the page can hold a word of the other script. */
function piecesOf(run: Run): Piece[] {
  const { text, direction } = run;
  const other = direction === 'rtl' ? 'ltr' : 'rtl';
  const pieces: Piece[] = [];
  let from = 0;
  const all = text.matchAll(direction === 'rtl' ? IN_RTL : RTL_IN_LTR);
  for (const { 0: found, index, groups } of all) {
    if (index > from) pieces.push({ run, text: text.slice(from, index), direction });
    const isNumber = groups?.['slash'] !== undefined;
    pieces.push({ run, text: found, direction: other, ...(isNumber ? { isNumber } : {}) });
    from = index + found.length;
  }
  if (from < text.length) pieces.push({ run, text: text.slice(from), direction });
  return pieces;
}

const SAYS_ITSELF = /[\p{L}\p{N}]/u;

/**
 * Pieces with their direction. Spaces and signs alone have the one of what stands on both sides, and
 * otherwise that of the paragraph (as rules N1 and N2 of the Unicode algorithm): a space marked right to
 * left between two English words would make them change places.
 */
export function directed(runs: readonly Run[], paragraph: Direction): Piece[] {
  const pieces = runs.flatMap(piecesOf);
  return pieces.map((piece, at) => {
    if (SAYS_ITSELF.test(piece.text)) return piece;
    const before = pieces.slice(0, at).findLast(({ text }) => SAYS_ITSELF.test(text));
    const after = pieces.slice(at + 1).find(({ text }) => SAYS_ITSELF.test(text));
    const isBetween =
      before !== undefined &&
      before.direction === after?.direction &&
      before.isNumber !== true &&
      after.isNumber !== true;
    return { ...piece, direction: isBetween ? before.direction : paragraph };
  });
}

/** Soft hyphens show in Word where they stand. A line break inside a run was only the end of a line. */
const tidy = (text: string) => text.replaceAll('\u00AD', '').replace(/\s*[\r\n]+\s*/g, ' ');

/**
 * A number that runs from the left can stand in an Arabic paragraph. A space between its digits, or the low
 * quotation mark that some fonts give for a comma, would let the paragraph turn its parts round there. The
 * space that breaks no line and the comma do not: Unicode counts both as parts of a number.
 */
const asOneNumber = (text: string) =>
  text.replace(/(?<=\p{Nd}) (?=\p{Nd})/gu, '\u00A0').replace(/(?<=\p{Nd})\u201A(?=\p{Nd})/gu, ',');

const textXml = (text: string) =>
  text
    .split('\t')
    .map((part) => (part === '' ? '' : `<w:t xml:space="preserve">${escaped(part)}</w:t>`))
    .join('<w:tab/>');

/** A run of Word: its properties are those that the writer gives, and the text is tidied here. */
export const pieceXml = ({ text, direction }: Piece, properties: string): string => {
  const isNumber = direction === 'ltr' && !/\p{L}/u.test(text);
  const own = textXml(isNumber ? asOneNumber(tidy(text)) : tidy(text));
  return own === '' ? '' : `<w:r>${properties}${own}</w:r>`;
};

/** Text of one page in a paragraph. One that goes on over the end of a page has several. */
export interface Segment {
  /** Bookmarks that stand before it. */
  readonly marks: string;
  readonly runs: readonly Run[];
}

/** What the runs of a paragraph become: neighbours that look the same are one, with no spaces at its ends. */
export function arranged(
  segments: readonly Segment[],
  paragraph: Direction,
  looksAlike: (one: Run, other: Run) => boolean,
): { readonly marks: string; readonly pieces: readonly Piece[] }[] {
  const trimmed = segments.map(({ marks, runs }, at) => {
    const started = at === 0 ? withoutEnd(runs, 'start') : [...runs];
    return { marks, runs: at === segments.length - 1 ? withoutEnd(started, 'end') : started };
  });
  return trimmed.map(({ marks, runs }) => {
    const pieces: Piece[] = [];
    for (const piece of directed(runs, paragraph)) {
      const last = pieces.at(-1);
      if (last?.direction === piece.direction && looksAlike(last.run, piece.run))
        pieces[pieces.length - 1] = { ...last, text: last.text + piece.text };
      else pieces.push(piece);
    }
    return { marks, pieces };
  });
}

export const segmentsXml = (
  segments: readonly Segment[],
  paragraph: Direction,
  style: Look,
): string =>
  arranged(segments, paragraph, isAlike)
    .map(
      ({ marks, pieces }) =>
        marks +
        pieces
          .map((piece) => {
            const rtl = piece.direction === 'rtl' ? mark('rtl') : '';
            return pieceXml(piece, runProperties({ ...lookProperties(piece.run, style), rtl }));
          })
          .join(''),
    )
    .join('');

const isAlike = (one: Run, other: Run) =>
  one.size === other.size &&
  one.isBold === other.isBold &&
  one.isItalic === other.isItalic &&
  one.colour === other.colour;

/** Tabs stay: a row that is written as text can begin with an empty cell. */
function withoutEnd(runs: readonly Run[], end: 'start' | 'end'): Run[] {
  const all = [...runs];
  const [at, spaces] = end === 'start' ? [0, /^[ \r\n]+/] : [-1, /[ \r\n]+$/];
  for (let run = all.at(at); run !== undefined; run = all.at(at)) {
    const text = run.text.replace(spaces, '');
    all.splice(at, 1);
    if (text === '') continue;
    return end === 'start' ? [{ ...run, text }, ...all] : [...all, { ...run, text }];
  }
  return all;
}
