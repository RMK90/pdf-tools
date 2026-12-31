import type { Box, PlacedWord } from '@pdf-tools/pdf-core';

/** Finding words in the text of a page (docs/tools/edit-pdf-reader.md, "Search"). */

/** From a letter of the text up to the one after the last. */
export type Range = readonly [from: number, to: number];

/** Vowel signs and the stroke that makes a word longer, which few people type. */
const UNSEEN = /[\p{Mn}\u0640\u200B-\u200F\u061C\u2066-\u2069]/gu;
const LIKE: Readonly<Record<string, string>> = { ς: 'σ', ى: 'ي', ی: 'ي', ک: 'ك' };
const WRITTEN_ALIKE = /[ςىیک]/g;
const DIGIT = /[\u0660-\u0669\u06F0-\u06F9]/g;

/**
 * What is compared: small letters without accents and vowel signs, Western digits, and one space
 * between words, lines and cells alike.
 */
export const foldText = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(UNSEEN, '')
    .replace(WRITTEN_ALIKE, (letter) => LIKE[letter] ?? letter)
    .replace(DIGIT, (digit) => String((digit.codePointAt(0) ?? 0) & 15))
    .replace(/\s/g, ' ');

export const foldQuery = (query: string): string => foldText(query).trim().replace(/ +/g, ' ');

/** How often it is there. Takes both from the functions above, and is quick enough for whole files. */
export function countIn(folded: string, query: string): number {
  if (query === '') return 0;
  let count = 0;
  for (let at = folded.indexOf(query); at >= 0; at = folded.indexOf(query, at + query.length)) {
    count++;
  }
  return count;
}

/** Where it is. */
export function findIn(text: string, query: string): Range[] {
  const wanted = foldQuery(query);
  if (wanted === '') return [];
  let own = '';
  /** For every letter that is compared, where the one that it came from begins. */
  const starts: number[] = [];
  let at = 0;
  for (const letter of text) {
    const folded = foldText(letter);
    for (let index = 0; index < folded.length; index++) starts.push(at);
    own += folded;
    at += letter.length;
  }
  starts.push(text.length);
  const ranges: Range[] = [];
  for (
    let from = own.indexOf(wanted);
    from >= 0;
    from = own.indexOf(wanted, from + wanted.length)
  ) {
    const last = starts[from + wanted.length - 1] ?? 0;
    // The signs that follow the last letter belong to it, and the space after it does not.
    const next = starts.slice(from + wanted.length).find((start) => start > last) ?? text.length;
    ranges.push([starts[from] ?? 0, next]);
  }
  return ranges;
}

/** Whether a word is read from the right. */
export const isRtlWord = (text: string): boolean =>
  /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(text) && !/^[\p{Nd}\p{P}\s]*$/u.test(text);

/** The part of a word between two of its letters, as if all of them were as wide. */
export function partOf({ text, box }: Pick<PlacedWord, 'text' | 'box'>, [from, to]: Range): Box {
  const [left, top, right, bottom] = box;
  const across = (letters: number) => ((right - left) * letters) / Math.max(text.length, 1);
  const [first, last] = [Math.max(from, 0), Math.min(to, text.length)];
  return isRtlWord(text)
    ? [right - across(last), top, right - across(first), bottom]
    : [left + across(first), top, left + across(last), bottom];
}

/** The places of a range on its page: one for each line, or more where cells stand apart. */
export function boxesOf(words: readonly PlacedWord[], [from, to]: Range): Box[] {
  const boxes: Box[] = [];
  let line = -1;
  for (const word of words) {
    if (word.from >= to) break;
    if (word.from + word.text.length <= from) continue;
    const box = partOf(word, [from - word.from, to - word.from]);
    const before = boxes.at(-1);
    const isNear =
      before !== undefined &&
      Math.max(box[0] - before[2], before[0] - box[2]) < (box[3] - box[1]) * 1.5;
    if (word.line === line && isNear) boxes[boxes.length - 1] = around(before, box);
    else boxes.push(box);
    line = word.line;
  }
  return boxes;
}

const around = (one: Box, other: Box): Box => [
  Math.min(one[0], other[0]),
  Math.min(one[1], other[1]),
  Math.max(one[2], other[2]),
  Math.max(one[3], other[3]),
];
