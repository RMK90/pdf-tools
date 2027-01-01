import type { Box } from './letter.ts';
import { directionProblem, isBox, type Direction } from './direction.ts';

/**
 * What text recognition gives, and what the text layer and later tools take. The contract between them: the
 * one that reads pictures and the one that writes PDF files know nothing of each other.
 *
 * Nothing here is sure. A word says what the engine took a picture for, and "confidence" is a poor witness:
 * "unread" finds the pages that were read badly (docs/studies/ocr.md, "What the engine does not say").
 */
export interface RecognisedText {
  /** The languages that were asked for, as in "ar". The first is the language of the page. */
  readonly languages: readonly string[];
  /** Only pages that were read. One that has text already, or was left out, is not here. By their number. */
  readonly pages: readonly RecognisedPage[];
}

export interface RecognisedPage {
  /** Counted from 0. */
  readonly page: number;
  /** In points, of the page as it shows: after its own rotation and its crop box. */
  readonly width: number;
  readonly height: number;
  /**
   * How far the print leans on the page, clockwise in degrees, as on a sheet that lay crooked in the scanner.
   * All places are measured on the page turned back by it around its middle, where lines are level.
   * "onPage" leads from there to the page as it shows.
   */
  readonly slant: number;
  /** Which way most lines run. */
  readonly direction: Direction;
  /** In the order in which they are read. */
  readonly lines: readonly RecognisedLine[];
  /** Share of the print that lies outside of every word, from 0 to 1. Over 0.25 a page was read badly. */
  readonly unread: number;
  /** Why there is no line although there is print, where the page itself says so. */
  readonly nothing?: NothingRead;
  /**
   * Thin boxes: the lines that are drawn on the page, such as those of a table, on the level page as well. Not
   * here if nobody looked for them.
   */
  readonly drawnLines?: readonly Box[];
}

/**
 * The page lies on its head or its side, its letters are not those of the language that was asked for, or it
 * was given up, since reading it would have held up all the others.
 */
export type NothingRead = 'turned' | 'other-letters' | 'given-up';

export interface RecognisedLine {
  readonly direction: Direction;
  readonly box: Box;
  /** Where its letters stand, from the top. */
  readonly baseline: number;
  /** In the order in which they are read: in an Arabic line the first one stands at the right. */
  readonly words: readonly RecognisedWord[];
}

export interface RecognisedWord {
  /** As it is typed, never as it is seen, without spaces and without signs for the direction. */
  readonly text: string;
  readonly box: Box;
  /** That of its letters. A number is "ltr", also with the digits ٠ to ٩. */
  readonly direction: Direction;
  /** What the engine says, from 0 to 1. */
  readonly confidence: number;
}

/** Over this share of print outside of words, a page is named as one that could not be read well. */
export const UNREAD_LIMIT = 0.25;

/** From 0 to 1, of all words of a page together. Nine of ten pages have more, also poor ones. */
const SURE_PAGE = 0.6;

/** Whether nobody read the page to its end. It holds nothing then, and is not called hard to read. */
export const isGivenUp = ({ nothing }: Pick<RecognisedPage, 'nothing'>): boolean =>
  nothing === 'given-up';

/** Whether people have to be told that a page was read badly, as far as that can be told. */
export function isHardToRead({ unread, lines }: Pick<RecognisedPage, 'unread' | 'lines'>): boolean {
  const words = lines.flatMap((line) => line.words);
  const sum = words.reduce((all, { confidence }) => all + confidence, 0);
  return unread > UNREAD_LIMIT || sum < SURE_PAGE * words.length;
}

type Point = readonly [x: number, y: number];

/** From a place on the level page to the page as it shows, both in points from the top left corner. */
export function onPage(
  { width, height, slant }: Pick<RecognisedPage, 'width' | 'height' | 'slant'>,
  [x, y]: Point,
): Point {
  const angle = (slant * Math.PI) / 180;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const [across, down] = [x - width / 2, y - height / 2];
  return [width / 2 + across * cos - down * sin, height / 2 + across * sin + down * cos];
}

/** What breaks this contract, in words for a developer. None of it quotes the text. */
export function recognisedProblems({ languages, pages }: RecognisedText): string[] {
  const problems: string[] = [];
  if (languages.length === 0) problems.push('no language');
  let before = -1;
  for (const { page, width, height, slant, lines, unread, nothing, drawnLines } of pages) {
    const at = `page ${String(page)}`;
    if (!Number.isInteger(page) || page <= before) problems.push(`${at}: not in order`);
    before = page;
    if (!(width > 0 && height > 0)) problems.push(`${at}: no size`);
    if (!(Math.abs(slant) <= 45)) problems.push(`${at}: slant`);
    if (!(unread >= 0 && unread <= 1)) problems.push(`${at}: unread`);
    if (nothing !== undefined && lines.length > 0) problems.push(`${at}: lines, and why not`);
    if (drawnLines?.some((line) => !isBox(line)) === true) problems.push(`${at}: drawn line`);
    for (const [index, line] of lines.entries()) {
      const own = `${at}, line ${String(index)}`;
      if (!isBox(line.box)) problems.push(`${own}: box`);
      if (line.words.length === 0) problems.push(`${own}: empty`);
      const [, top, , bottom] = line.box;
      if (!(line.baseline >= top && line.baseline <= bottom)) problems.push(`${own}: baseline`);
      for (const [place, word] of line.words.entries()) {
        const name = `${own}, word ${String(place)}`;
        if (!isBox(word.box)) problems.push(`${name}: box`);
        if (word.text === '' || /\s/u.test(word.text)) problems.push(`${name}: space`);
        if (!(word.confidence >= 0 && word.confidence <= 1)) problems.push(`${name}: confidence`);
        const wrong = directionProblem(word);
        if (wrong !== undefined) problems.push(`${name}: ${wrong}`);
      }
    }
  }
  return problems;
}
