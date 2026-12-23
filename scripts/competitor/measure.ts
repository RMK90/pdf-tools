import * as mupdf from 'mupdf';
import { countErrors } from '../arabic/cer.ts';
import { readPdf } from './read-pdf.ts';
import { openPdf } from './read.ts';

export type Score = 0 | 1 | 2 | 3;

/**
 * What the scores of docs/TEST_LIBRARY.md mean in numbers. A result gets the highest score of which
 * it meets every condition. All are shares from 0 to 1.
 *
 * - "characterErrorRate": characters to insert, remove or replace, of those of the true text.
 *   Spacing, line breaks, tatweel, other forms of the same letter and the shape of digits (1 or ١)
 *   do not count. Missing diacritics do.
 * - "order": of the words that are there, how many follow each other as they should.
 * - "digits": of the numbers, how many are there exactly. One wrong number can cost money, so a
 *   perfect score needs all of them.
 */
export const TEXT_SCORES = {
  /** Correct. */
  3: { characterErrorRate: 0.02, order: 0.98, digits: 1 },
  /** Usable with visible errors. */
  2: { characterErrorRate: 0.15, order: 0.9, digits: 0.8 },
} as const;

/** Text is present, but badly broken: at most this many errors, or at least this many words. */
export const TEXT_PRESENT = { characterErrorRate: 0.6, words: 0.3 } as const;

export const COMPRESSION = {
  /** Share of the text that has to survive for a score of 2 or 3, and at all. */
  textKept: 0.98,
  textUsable: 0.5,
  /** Mean difference between the pages, of 255 levels of grey, at a size for a quick look. */
  difference: 12,
  /** A file counts as smaller from here. */
  ratio: 0.95,
} as const;

export interface TextMeasure {
  readonly score: Score;
  readonly characterErrorRate: number;
  readonly order: number;
  readonly digits: number;
}

/** Compares the readings of a result with the true text. The best one counts. */
export function measureText(truth: string, readings: readonly string[]): TextMeasure {
  const measures = readings.map((reading) => measureReading(tidy(truth), tidy(reading)));
  const [best] = measures.sort(
    (one, other) => other.score - one.score || one.characterErrorRate - other.characterErrorRate,
  );
  return best ?? { score: 0, characterErrorRate: 1, order: 0, digits: 0 };
}

function measureReading(truth: string, reading: string): TextMeasure {
  const errors = countErrors(truth, reading);
  const characterErrorRate =
    errors === undefined ? 1 : Math.min(1, errors.characterErrors / errors.characters);
  const [wanted, given] = [wordsOf(truth), wordsOf(reading)];
  const found = shared(wanted, given);
  const order = found === 0 ? 0 : longestCommon(wanted, given) / found;
  const numbers = numbersOf(truth);
  const digits = numbers.length === 0 ? 1 : shared(numbers, numbersOf(reading)) / numbers.length;
  const meets = (level: 2 | 3) =>
    characterErrorRate <= TEXT_SCORES[level].characterErrorRate &&
    order >= TEXT_SCORES[level].order &&
    digits >= TEXT_SCORES[level].digits;
  const isPresent =
    characterErrorRate <= TEXT_PRESENT.characterErrorRate ||
    found / wanted.length >= TEXT_PRESENT.words;
  const score = meets(3) ? 3 : meets(2) ? 2 : isPresent ? 1 : 0;
  return { score, characterErrorRate, order, digits };
}

/** Takes away differences that a reader does not see. */
function tidy(text: string): string {
  return (
    text
      .replace(/[\uFB50-\uFDFF\uFE70-\uFEFE]+/g, (forms) => forms.normalize('NFKC'))
      .replace(/[\u0640\u061C\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
      .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
      .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
      // Tanwin is typed before or after its alef.
      .replace(/([\u0627\u0649])\u064B/g, '\u064B$1')
      .replaceAll('٫', '.')
      .replaceAll('٬', ',')
      .replaceAll('٪', '%')
      .replaceAll('ی', 'ي')
      .replaceAll('ک', 'ك')
      .normalize('NFC')
  );
}

const wordsOf = (text: string) => text.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const numbersOf = (text: string) => text.match(/\d+(?:[.,:/]\d+)*/g) ?? [];

/** How many of the wanted ones are there, each as often as it is wanted. */
function shared(wanted: readonly string[], given: readonly string[]): number {
  const left = new Map<string, number>();
  for (const item of given) left.set(item, (left.get(item) ?? 0) + 1);
  return wanted.filter((item) => {
    const count = left.get(item) ?? 0;
    left.set(item, count - 1);
    return count > 0;
  }).length;
}

/** Length of the longest row of words that both have in the same order. */
function longestCommon(one: readonly string[], other: readonly string[]): number {
  let row = new Uint32Array(other.length + 1);
  for (const word of one) {
    const next = new Uint32Array(other.length + 1);
    for (let at = 1; at <= other.length; at++) {
      next[at] =
        other[at - 1] === word ? (row[at - 1] ?? 0) + 1 : Math.max(row[at] ?? 0, next[at - 1] ?? 0);
    }
    row = next;
  }
  return row[other.length] ?? 0;
}

export interface CompressionMeasure {
  readonly score: Score;
  /** Size after, as a share of the size before. */
  readonly ratio: number;
  readonly pages: { readonly before: number; readonly after: number };
  readonly textKept: number;
}

/** Compares a compressed file with the one that was uploaded. */
export function measureCompression(before: Uint8Array, after: Uint8Array): CompressionMeasure {
  const [first, second] = [openPdf(before), openPdf(after)];
  try {
    const pages = { before: first.countPages(), after: second.countPages() };
    const ratio = after.length / before.length;
    const [text = '', result = ''] = [before, after].map((file) => tidy(readPdf(file)[0] ?? ''));
    const errors = text.trim() === '' ? undefined : countErrors(text, result);
    const textKept =
      errors === undefined ? 1 : Math.max(0, 1 - errors.characterErrors / errors.characters);
    const looksAlike = differenceOf(first, second) <= COMPRESSION.difference;
    const isUsable = pages.before === pages.after && textKept >= COMPRESSION.textUsable;
    const isWhole = textKept >= COMPRESSION.textKept && looksAlike;
    const score = !isUsable ? 0 : !isWhole ? 1 : ratio > COMPRESSION.ratio ? 2 : 3;
    return { score, ratio, pages, textKept };
  } finally {
    first.destroy();
    second.destroy();
  }
}

/** Every file of the kit has one page. */
function differenceOf(first: mupdf.Document, second: mupdf.Document): number {
  const [one = [], other = []] = [first, second].map((document) => greyOf(document.loadPage(0)));
  if (one.length !== other.length) return 255;
  return one.reduce((sum, level, at) => sum + Math.abs(level - (other[at] ?? 0)), 0) / one.length;
}

function greyOf(page: mupdf.Page): number[] {
  const [left, top, right, bottom] = page.getBounds();
  const scale = mupdf.Matrix.scale(100 / (right - left), 140 / (bottom - top));
  return [...page.toPixmap(scale, mupdf.ColorSpace.DeviceGray, false).getPixels()];
}
