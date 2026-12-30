import type {
  Box,
  Direction,
  NothingRead,
  RecognisedLine,
  RecognisedPage,
  RecognisedWord,
} from '@pdf-tools/reading';
import type { RawLine } from './tesseract.ts';

export interface PageFacts {
  /** Counted from 0. */
  readonly page: number;
  /** In points, as the page shows. */
  readonly size: readonly [width: number, height: number];
  /** In dots, as it was drawn. */
  readonly picture: { readonly width: number; readonly height: number };
  /** How far the print leans, clockwise in degrees. */
  readonly slant: number;
  readonly unread: number;
  readonly nothing?: NothingRead;
  /** The first language that was asked for, as in "ar". */
  readonly language: string;
}

const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const DIRECTION_SIGNS = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/gu;
const SHAPES = /[\uFB50-\uFDFF\uFE70-\uFEFC]+/gu;

/** From what the engine says of a page to what the rest of the tool works with. */
export function recognisedPage(raw: readonly RawLine[], facts: PageFacts): RecognisedPage {
  const [width, height] = facts.size;
  const [across, down] = [width / facts.picture.width, height / facts.picture.height];
  const lines = raw.flatMap((line): RecognisedLine[] => {
    const direction = line.isLtr ? 'ltr' : 'rtl';
    const words = line.words.flatMap(({ text, confidence, bbox }): RecognisedWord[] => {
      const own = facts.language === 'es' ? withSpanishDots(typedText(text)) : typedText(text);
      const typed = line.isLtr ? own : asInArabic(own);
      if (typed === '') return [];
      const box: Box = [bbox.x0 * across, bbox.y0 * down, bbox.x1 * across, bbox.y1 * down];
      const runs = directionOf(typed) ?? direction;
      return [{ text: typed, box, direction: runs, confidence: clamp(confidence / 100, 0, 1) }];
    });
    const [first] = words;
    if (first === undefined) return [];
    const box = words.reduce((all, one) => around(all, one.box), first.box);
    const middle = ((line.baseline.y0 + line.baseline.y1) / 2) * down;
    return [{ direction, box, baseline: clamp(middle, box[1], box[3]), words }];
  });
  return {
    page: facts.page,
    width,
    height,
    slant: facts.slant,
    direction: mostly(lines) ?? (RTL_LANGUAGES.has(facts.language) ? 'rtl' : 'ltr'),
    lines,
    unread: facts.unread,
    ...(facts.nothing && { nothing: facts.nothing }),
  };
}

/** The languages of the site that run from the right, for a page without a letter. */
const RTL_LANGUAGES = new Set(['ar']);

/** Letters as they are typed. The engine puts signs for the direction beside numbers. */
export const typedText = (text: string): string =>
  text
    .replaceAll(DIRECTION_SIGNS, '')
    .replaceAll(SHAPES, (shapes) => shapes.normalize('NFKC'))
    .replaceAll(/\s+/gu, '');

/**
 * The Spanish data often reads the ü of "antigüedad" as ú, ii or ti, or loses the dots. No Spanish word has
 * "gúe", "giie", "gtie", "giedad" or "guedad", so nothing else is meant. See docs/studies/five-languages.md.
 */
const withSpanishDots = (text: string): string =>
  text
    .replaceAll(/(?<=g)(?:ú|[it]i)(?=[eiéí])|(?<=g)[iu](?=edad)/gu, 'ü')
    .replaceAll(/(?<=G)(?:Ú|[IT]I)(?=[EIÉÍ])|(?<=G)[IU](?=EDAD)/gu, 'Ü');

/** A word of an Arabic line. One in Latin letters came as it is read, from the left. */
const asInArabic = (text: string): string =>
  withArabicSigns(/\p{Script=Latin}/u.test(text) ? text : withRangesTurned(text));

/** What the engine ends a word with in the signs of Latin text. Inside "3,482" the comma stays. */
const ARABIC_SIGNS: Readonly<Record<string, string>> = { ',': '،', ';': '؛', '?': '؟' };
const withArabicSigns = (text: string): string =>
  text.replace(
    /(?<=[\p{L}\p{M}\p{N}%٪)\]»"]|^)[,;?](?=[)»"]?$)/u,
    (sign) => ARABIC_SIGNS[sign] ?? sign,
  );

/**
 * Numbers with a hyphen between them stand from the right in an Arabic line, as the bidirectional algorithm
 * has it: "2021-2030" is seen as "2030-2021", which is how the engine reads it. The other signs inside a
 * number, as in a date, turn nothing round. "packages/reading" does the same with the text of a file.
 */
const withRangesTurned = (text: string): string =>
  text.replaceAll(
    /[\p{Nd}.,:/]*\p{Nd}(?:[-\u2013\u2212]\p{Nd}[\p{Nd}.,:/]*(?<=\p{Nd}))+/gu,
    (range) =>
      range
        .split(/([-\u2013\u2212])/u)
        .reverse()
        .join(''),
  );

/** Undefined for a word of signs alone, which runs as its line does. */
function directionOf(text: string): Direction | undefined {
  if (/\p{L}/u.test(text)) return RTL.test(text) ? 'rtl' : 'ltr';
  return /\p{N}/u.test(text) ? 'ltr' : undefined;
}

/** By letters, since a number says nothing. */
function mostly(lines: readonly RecognisedLine[]): Direction | undefined {
  let [ltr, rtl] = [0, 0];
  for (const { words } of lines) {
    for (const { text } of words) {
      const letters = text.match(/\p{L}/gu)?.length ?? 0;
      if (directionOf(text) === 'rtl') rtl += letters;
      else ltr += letters;
    }
  }
  if (ltr === rtl) return undefined;
  return ltr > rtl ? 'ltr' : 'rtl';
}

const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));

const around = (a: Box, b: Box): Box => [
  Math.min(a[0], b[0]),
  Math.min(a[1], b[1]),
  Math.max(a[2], b[2]),
  Math.max(a[3], b[3]),
];
