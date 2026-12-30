import type { NothingRead } from '@pdf-tools/reading';
import { boxOf, cutOut } from './numbers.ts';
import { typedText } from './page.ts';
import type { Grey } from './picture.ts';
import type { RawLine, RawWord, Tesseract } from './tesseract.ts';

/** Of all words together, from 0 to 100. Most upright pages had 71 and more, and none on its head over 51. */
export const UPRIGHT = 60;
/** How much surer the engine is of a page the right way up. It was 12 and more, and 2 at most on other letters. */
const SURER = 8;
/** Of the page, as wide as high, in heights of a line. It says which way is up as well as all of the page. */
const PIECE = 20;
/** Of a line of a page without one, in inches. */
const LINE = 0.22;
/**
 * The engine doubts every word that has its vowel marks, however clean the print. So in these languages an
 * unsure page can be a good one.
 */
const DOUBTS_MARKS: ReadonlySet<string> = new Set(['ar']);
/** Words that are read as Latin letters, to tell a page in them. More say no more. */
const SAMPLES = 8;
const LATIN = /^\P{L}*\p{Script=Latin}{3,}\P{L}*$/u;

type Page = Pick<Tesseract, 'read' | 'readWords' | 'canReadNumbers'>;

/**
 * Whether what was read is text at all. Upside down, or in letters that it does not know, the engine finds
 * every word, reads none of them right, and is not sure of them. Then the page is not read, and "nothing"
 * says why, where that can be told.
 */
export function judged(
  engine: Page,
  lines: readonly RawLine[],
  { picture, dpi, slant }: { readonly picture: Grey; readonly dpi: number; readonly slant: number },
  language: string,
): { readonly isText: boolean; readonly nothing?: NothingRead } {
  const words = lines.flatMap((line) => line.words);
  if (sureOf(words) >= UPRIGHT) return { isText: true };
  const piece = pieceOf(
    picture,
    [
      middleOf(words.map(({ bbox }) => (bbox.x0 + bbox.x1) / 2)),
      middleOf(words.map(({ bbox }) => (bbox.y0 + bbox.y1) / 2)),
    ],
    Math.round(PIECE * middleOf(words.map(({ bbox }) => bbox.y1 - bbox.y0))),
  );
  const sure = (one: Grey) => sureOf(engine.read(one, dpi).lines.flatMap((line) => line.words));
  const surer = sure(piece) - sure(onItsHead(piece));
  if (surer < -SURER) return { isText: false, nothing: 'turned' };
  const doubtsMarks = DOUBTS_MARKS.has(language);
  if (surer > SURER && doubtsMarks) return { isText: true };
  // Without Arabic there is no second language that could say more.
  const isOther = !doubtsMarks || isInLatinLetters(engine, words, { picture, dpi, slant });
  return isOther ? { isText: false, nothing: 'other-letters' } : { isText: false };
}

/** Undoubted where there is no word. */
const sureOf = (words: readonly RawWord[]): number =>
  words.length === 0
    ? 100
    : words.reduce((sum, { confidence }) => sum + confidence, 0) / words.length;

/** A square of a page around a place, or as much of it as the page has. */
function pieceOf(picture: Grey, [x, y]: Place, side: number): Grey {
  const { width: across, height: down, dots } = picture;
  const [width, height] = [Math.min(across, side), Math.min(down, side)];
  const start = (middle: number, own: number, all: number) =>
    Math.round(Math.min(all - own, Math.max(0, middle - own / 2)));
  const [left, top] = [start(x, width, across), start(y, height, down)];
  const piece = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const from = (top + y) * across + left;
    piece.set(dots.subarray(from, from + width), y * width);
  }
  return { width, height, dots: piece };
}

/**
 * Whether a page without a word lies on its side: turned back, it has words. Only to say why it has none,
 * since the contract has no word for a quarter turn.
 */
export function isOnItsSide(engine: Page, picture: Grey, dpi: number): boolean {
  const piece = quarterTurned(
    pieceOf(picture, middleOfInk(picture), Math.round(PIECE * LINE * dpi)),
  );
  return [piece, onItsHead(piece)].some((one) => {
    const words = engine.read(one, dpi).lines.flatMap((line) => line.words);
    return words.length > 4 && sureOf(words) >= UPRIGHT;
  });
}

function quarterTurned({ width, height, dots }: Grey): Grey {
  const turned = new Uint8Array(dots.length);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      turned[x * height + height - 1 - y] = dots[y * width + x] ?? 255;
  return { width: height, height: width, dots: turned };
}

type Place = readonly [x: number, y: number];
const middleOf = (values: readonly number[]): number =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

/** Where most of the ink is. */
function middleOfInk({ width, height, dots }: Grey): Place {
  let [count, across, down] = [0, 0, 0];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if ((dots[y * width + x] ?? 255) < INK) {
        count++;
        across += x;
        down += y;
      }
  return count === 0 ? [width / 2, height / 2] : [across / count, down / count];
}
const INK = 140;

const onItsHead = ({ width, height, dots }: Grey): Grey => ({
  width,
  height,
  dots: dots.slice().reverse(),
});

function isInLatinLetters(
  engine: Page,
  words: readonly RawWord[],
  { picture, dpi, slant }: { readonly picture: Grey; readonly dpi: number; readonly slant: number },
): boolean {
  if (!engine.canReadNumbers) return false;
  const longest = words
    .toSorted((a, b) => b.bbox.x1 - b.bbox.x0 - a.bbox.x1 + a.bbox.x0)
    .slice(0, SAMPLES);
  const boxes = words.map(boxOf);
  const latin = longest.filter((word) => {
    const own = boxOf(word);
    const others = boxes.filter((box) => box.some((side, at) => side !== own[at]));
    const seen = engine.readWords(cutOut(picture, slant, own, others), dpi);
    return seen.some(({ text, confidence }) => LATIN.test(typedText(text)) && confidence > 80);
  });
  return latin.length > longest.length / 2;
}
