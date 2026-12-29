import { UNREAD_LIMIT, type RecognisedPage } from '@pdf-tools/reading';
import { seenIn, unpackedNet, type Net } from './digit-net.ts';
import { stripOf } from './digit-strip.ts';
import { digitWeights } from './digit-weights.ts';
import { withEasternNumbers } from './digits.ts';
import { withNumbersReadAgain } from './numbers.ts';
import { recognisedPage, typedText } from './page.ts';
import { dpiOf, evenLight, greyOf, type Drawn, type Grey } from './picture.ts';
import type { RawLine, Tesseract } from './tesseract.ts';
import { unreadShare } from './unread.ts';

export interface PageToRead {
  /** Counted from 0. */
  readonly page: number;
  /** In points, as the page shows. */
  readonly size: readonly [width: number, height: number];
  readonly drawn: Drawn;
}

interface Attempt {
  readonly slant: number;
  readonly lines: readonly RawLine[];
  readonly unread: number;
}

/**
 * Reads one page as it was drawn. Every page is straightened. Where much print was left out, it is read
 * once more with even light, and the attempt that left out less counts. The numbers of Arabic lines are
 * read a second time (docs/tools/recognition.md).
 */
export function readPage(
  engine: Tesseract,
  { page, size, drawn }: PageToRead,
  language: string,
): RecognisedPage {
  const { width, height } = drawn;
  const dpi = dpiOf(drawn, size);
  const grey = greyOf(drawn);
  const even = evenLight(grey, dpi);
  const attempt = (picture: Grey): Attempt => {
    const { slant, lines: all } = engine.read(picture, dpi);
    const lines = isUpright(all) ? all.filter(runsAcross) : [];
    const boxes = lines
      .flatMap(({ words }) => words.filter(({ text }) => typedText(text) !== ''))
      .map(({ bbox }) => [bbox.x0, bbox.y0, bbox.x1, bbox.y1] as const);
    return { slant, lines, unread: unreadShare(even, { dpi, slant, boxes }) };
  };
  const first = attempt(grey);
  const second = first.unread > UNREAD_LIMIT ? attempt(even) : first;
  const best = second.unread < first.unread ? second : first;
  const lines = engine.canReadNumbers ? withNumbers(engine, best, even, dpi) : best.lines;
  return recognisedPage(lines, {
    page,
    size,
    picture: { width, height },
    slant: best.slant,
    unread: best.unread,
    language,
  });
}

/** Both readers of numbers in Arabic lines: that of ٠ to ٩, then the one of 0 to 9 for what is left. */
function withNumbers(engine: Tesseract, { lines, slant }: Attempt, picture: Grey, dpi: number) {
  digits ??= unpackedNet(digitWeights);
  const net = digits;
  const page = { picture, slant };
  const known = new Set(lines.flatMap(({ words }) => words));
  return withNumbersReadAgain(
    withEasternNumbers(lines, page, (cut, line) => seenIn(net, stripOf(cut, line))),
    page,
    (cut) => engine.readNumber(cut, dpi),
    (word) => !known.has(word),
  );
}
let digits: Net | undefined;

/** Of all words together, from 0 to 100. Upright pages had 71 and more, poor ones too, others 51 at most. */
const UPRIGHT = 60;

/** Upside down, the engine finds every word, reads none of them right, and is not sure of them. */
function isUpright(lines: readonly RawLine[]): boolean {
  const words = lines.flatMap((line) => line.words);
  const sum = words.reduce((total, { confidence }) => total + confidence, 0);
  return sum >= UPRIGHT * words.length;
}

/**
 * The engine also reads lines that run up or down. What it gives for a page has no word for them, and one
 * who took such a line for a level one would write letters as high as the page. They count as not read.
 */
function runsAcross({ words }: RawLine): boolean {
  const boxes = words.map(({ bbox }) => bbox);
  const wide = Math.max(...boxes.map(({ x1 }) => x1)) - Math.min(...boxes.map(({ x0 }) => x0));
  const high = Math.max(...boxes.map(({ y1 }) => y1)) - Math.min(...boxes.map(({ y0 }) => y0));
  const letters = words.reduce((sum, { text }) => sum + typedText(text).length, 0);
  return letters < 3 || high <= 1.5 * wide;
}
