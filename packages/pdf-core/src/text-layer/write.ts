import type * as mupdf from 'mupdf';
import {
  onPage,
  type RecognisedLine,
  type RecognisedPage,
  type RecognisedWord,
} from '@pdf-tools/reading';
import { pageFrame, seenSize, seenToPage } from '../page-frame.ts';
import { asSeen } from './as-seen.ts';
import {
  ABOVE,
  BELOW,
  plainSign,
  SIGN_WIDTH,
  widthOf,
  type Sign,
  type UnseenFont,
} from './font.ts';
import { withPercent, type Piece } from './percent.ts';

/**
 * A line is at most so much higher than most of its words. One word that was taken for a high one would
 * otherwise give all of them a size that readers of PDF files take for a heading.
 */
const HIGHEST = 1.2;
/** Shares of the height of a line. Readers find the end of a word by the room behind it. */
const [ROOM, NARROWEST] = [0.25, 0.1];
/** A word gives up at most half of its width to that room. */
const MOST_SHRUNK = 0.5;
/** Beyond such a gap, in shares of the height, Firefox takes what follows for another piece of text. */
const WIDE_GAP = 0.6;
/**
 * Up to this slant, in degrees, each word of a line stands level, a little lower or higher than the one
 * before. Beyond it the words lean as the print does. Readers differ in what they can put in order again,
 * and Firefox cannot do it at all with Arabic that leans. Measured, see docs/tools/text-layer.md, "Slanted
 * pages".
 */
const LEVEL = { ltr: 2.5, rtl: 5 } as const;

/**
 * A whole line stands level where the print at its ends is at most so far off, in shares of its height. All
 * readers find such a line in one piece.
 */
const DRIFT = 0.5;

type Point = readonly [x: number, y: number];

export interface Layer {
  /** The operators, which take the font by the name that "addLayer" gives it. */
  readonly draw: (fontName: string) => string;
  readonly words: number;
}

/**
 * The unseen text of one page. Words whose place the page has signs of its own for are left out: they would
 * be in the file twice.
 */
export function layerOf(
  mu: typeof mupdf,
  page: RecognisedPage,
  dictionary: mupdf.PDFObject,
  taken: readonly Point[],
  font: UnseenFont,
): Layer {
  const frame = pageFrame(dictionary);
  const [width, height] = seenSize(frame);
  const scale = [width / page.width, height / page.height] as const;
  if (Math.abs(scale[0] / scale[1] - 1) > 0.02) throw new Error('Not the size of this page');
  const toPaper = mu.Matrix.concat([scale[0], 0, 0, scale[1], 0, 0], seenToPage(frame));
  const own = taken.map((place) => levelPlace(page, place));
  const isTaken = ({ box: [x0, y0, x1, y1] }: RecognisedWord) =>
    own.some(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);

  const operators: string[] = [];
  for (const line of page.lines) {
    const isLevel = Math.abs(page.slant) <= LEVEL[line.direction];
    const angle = isLevel ? 0 : (page.slant * Math.PI) / 180;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const [from, , to] = line.box;
    for (const { x, middle: own, baseline, size, stretch, signs } of placed(
      line,
      isTaken,
      !isLevel,
    )) {
      const drift = (Math.abs(Math.sin((page.slant * Math.PI) / 180)) * (to - from)) / 2;
      // What stands level is as high as the print is in its middle.
      const middle = drift <= DRIFT * size ? (from + to) / 2 : own;
      const [left, start] = onPage(page, [x, baseline]);
      const down = isLevel ? onPage(page, [middle, baseline])[1] : start;
      // From a sign, which grows up, to the page as it shows, which grows down.
      const upright: mupdf.Matrix = [size * cos, size * sin, size * sin, -size * cos, left, down];
      const matrix = mu.Matrix.concat(upright, toPaper).map(number).join(' ');
      operators.push(`${matrix} Tm ${number(stretch * 100)} Tz <${font.codes(signs)}> Tj`);
    }
  }
  return {
    words: operators.length,
    draw: (name) => ['q BT 3 Tr', `/${name} 1 Tf`, ...operators, 'ET Q', ''].join('\n'),
  };
}

interface Placed {
  readonly x: number;
  /** Of the whole word, also for a part of one. */
  readonly middle: number;
  readonly baseline: number;
  readonly size: number;
  /** How much wider than usual its signs are. */
  readonly stretch: number;
  readonly signs: readonly Sign[];
}

/** The words of a line from the left, with one height for all, on the level page. */
function placed(
  line: RecognisedLine,
  isTaken: (word: RecognisedWord) => boolean,
  isLeaning: boolean,
): Placed[] {
  // Asked for the whole line, since the words beside a word decide how it is seen.
  const seen = asSeen(
    line.words.map(({ text }) => text),
    line.direction,
  );
  const words = line.words
    .map(({ box, text }, at) => ({ box, text, letters: seen[at] ?? '' }))
    .filter((_, at) => !isTaken(line.words[at] as RecognisedWord))
    .sort((one, other) => one.box[0] - other.box[0]);
  const heights = words.map(({ box }) => box[3] - box[1]).sort((one, other) => one - other);
  const usual = heights[heights.length >> 1] ?? 0;
  const size = Math.max(1, Math.min(line.box[3] - line.box[1], usual * HIGHEST)) / (ABOVE + BELOW);
  const ends = words.map(({ box: [left, , right] }, at) =>
    Math.max(
      Math.min(right, (words[at + 1]?.box[0] ?? Infinity) - ROOM * size),
      left + (right - left) * MOST_SHRUNK,
      left + NARROWEST * size,
    ),
  );
  return words.flatMap(({ box: [left, top, , bottom], text, letters }, at) => {
    const end = ends[at] ?? left;
    // Recognition sometimes takes words above each other for one line. Then each stands where it is.
    const { baseline } = line;
    const isOnLine = baseline + BELOW * size >= top && baseline - ABOVE * size <= bottom;
    /** What stands on the left of it, up to the first wide gap, where Firefox begins anew. */
    const before = () => {
      let first = at;
      while (first > 0 && (words[first]?.box[0] ?? 0) - (ends[first - 1] ?? 0) < WIDE_GAP * size)
        first--;
      return words.slice(first, at).map((word) => word.letters);
    };
    const whole: Piece = {
      // The space belongs to the word, also to the last one: Chrome loses a letter that is alone.
      signs: Array.from(`${letters} `, plainSign),
      from: left,
      to: end,
    };
    const parts =
      line.direction === 'rtl'
        ? withPercent({ text, letters, left, end, size, isLeaning, before })
        : undefined;
    return (parts ?? [whole]).map(({ signs, from, to }) => ({
      x: from,
      middle: (left + end) / 2,
      baseline: isOnLine ? baseline : bottom,
      size,
      stretch: (to - from) / (widthOfAll(signs) * size),
      signs,
    }));
  });
}

/** Of what is written, without the space behind it, in heights of the line. */
const widthOfAll = (signs: readonly Sign[]) =>
  signs.reduce((sum, sign) => sum + (sign.letter === ' ' ? 0 : widthOf(sign)), 0) || SIGN_WIDTH;

/** From the page as it shows to the level page: the way back from "onPage". */
function levelPlace({ width, height, slant }: RecognisedPage, place: Point): Point {
  return onPage({ width, height, slant: -slant }, place);
}

const number = (value: number): string => {
  const text = value.toFixed(4).replace(/\.?0+$/, '');
  return text === '-0' ? '0' : text;
};

/**
 * Puts the layer on a page, before what the page draws itself. There it starts from a fresh state, whatever
 * the page leaves behind, and nothing of the page has to be changed: not a byte of its content.
 */
export function addLayer(
  document: mupdf.PDFDocument,
  page: mupdf.PDFObject,
  layer: Layer,
  font: mupdf.PDFObject,
): void {
  // The page may share its resources with others, so it gets its own.
  const resources = copyOf(document, page.getInheritable('Resources'));
  const fonts = copyOf(document, resources.get('Font'));
  let name = 'Unseen';
  for (let count = 2; !fonts.get(name).isNull(); count++) name = `Unseen${String(count)}`;
  fonts.put(name, font);
  resources.put('Font', fonts);
  page.put('Resources', resources);

  const contents = page.get('Contents');
  const pieces = document.newArray();
  pieces.push(document.addStream(layer.draw(name), {}));
  if (contents.isArray())
    contents.forEach((piece) => {
      pieces.push(piece);
    });
  else if (contents.isStream()) pieces.push(contents);
  page.put('Contents', pieces);
}

function copyOf(document: mupdf.PDFDocument, dictionary: mupdf.PDFObject): mupdf.PDFObject {
  const copy = document.newDictionary();
  if (dictionary.isDictionary())
    dictionary.forEach((value, key) => {
      copy.put(key, value);
    });
  return copy;
}
