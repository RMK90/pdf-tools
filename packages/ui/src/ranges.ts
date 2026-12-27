import { isLastPage } from '@pdf-tools/i18n/words';

/** A range of pages, counted from 1, both ends included. */
export type PageRange = readonly [first: number, last: number];

export type RangeError = 'empty' | 'syntax' | 'out-of-range' | 'reversed';

export type RangeResult =
  | { readonly ok: true; readonly ranges: readonly PageRange[] }
  /** "part" is the piece that is wrong, as it was typed. */
  | { readonly ok: false; readonly error: RangeError; readonly part: string };

/** Arabic-Indic and Persian digits, as Western ones. */
const DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g;
const digitOf = (character: string) =>
  String((character.codePointAt(0) ?? 0) - (character >= '\u06F0' ? 0x06f0 : 0x0660));
/** Hyphens, dashes and the minus sign. */
const DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g;
/** Marks of direction, which some keyboards add around digits. */
const MARKS = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

/**
 * Reads a list such as "1-3, 5, 8-". A range without an end runs to the last page, one without a
 * start from the first. "last" is the last page. Ranges keep their order and may repeat.
 */
export function parseRanges(text: string, pageCount: number): RangeResult {
  const parts = text.replaceAll('\u060C', ',').split(',');
  const ranges: PageRange[] = [];
  for (const typed of parts) {
    const part = typed.trim();
    if (part.replaceAll(MARKS, '').trim() === '') continue;
    const range = parsePart(part, pageCount);
    if (typeof range === 'string') return { ok: false, error: range, part };
    ranges.push(range);
  }
  return ranges.length === 0 ? { ok: false, error: 'empty', part: '' } : { ok: true, ranges };
}

function parsePart(part: string, pageCount: number): PageRange | RangeError {
  const plain = part
    .replaceAll(MARKS, '')
    .replaceAll(DIGITS, digitOf)
    .replaceAll(DASHES, '-')
    .trim();
  const ends = plain.split('-').map((end) => end.trim());
  if (ends.length > 2) return 'syntax';
  const [start = '', end = start] = ends;
  if (start === '' && end === '') return 'syntax';
  const first = start === '' ? 1 : numberOf(start, pageCount);
  const last = end === '' ? pageCount : numberOf(end, pageCount);
  if (first === undefined || last === undefined) return 'syntax';
  if (first < 1 || last > pageCount || first > pageCount || last < 1) return 'out-of-range';
  return first > last ? 'reversed' : [first, last];
}

function numberOf(text: string, pageCount: number): number | undefined {
  if (isLastPage(text)) return pageCount;
  return /^\d+$/.test(text) ? Number(text) : undefined;
}

/** The pages of the ranges, counted from 0, each once, in order. */
export function pagesIn(ranges: readonly PageRange[]): number[] {
  const pages = new Set<number>();
  for (const [first, last] of ranges)
    for (let page = first; page <= last; page++) pages.add(page - 1);
  return [...pages].sort((a, b) => a - b);
}

/** The runs of pages counted from 0, such as "1-3" and "5". */
export function pageRuns(pages: Iterable<number>): string[] {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let at = 0; at < sorted.length;) {
    const first = sorted[at] ?? 0;
    let last = first;
    while (sorted[at + 1] === last + 1) {
      last++;
      at++;
    }
    at++;
    parts.push(first === last ? String(first + 1) : `${String(first + 1)}-${String(last + 1)}`);
  }
  return parts;
}

/**
 * How pages are listed in every language: numbers, as people type them into the field, and not words.
 * That is why "Intl.ListFormat" has no part in it.
 */
export const inList = (runs: readonly string[]): string => runs.join(', ');

/** The shortest list of ranges for pages counted from 0, such as "1-3, 5". */
export const formatRanges = (pages: Iterable<number>): string => inList(pageRuns(pages));
