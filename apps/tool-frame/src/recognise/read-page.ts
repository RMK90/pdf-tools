import { UNREAD_LIMIT, type Box, type NothingRead, type RecognisedPage } from '@pdf-tools/reading';
import { withArabicCommas } from './commas.ts';
import type { drawnLines } from './drawn-lines.ts';
import { seenIn, unpackedNet, type Net } from './digit-net.ts';
import { stripOf } from './digit-strip.ts';
import { digitWeights } from './digit-weights.ts';
import { withEasternNumbers, type SeeDigits } from './digits.ts';
import { withLatinWords } from './latin.ts';
import { withListLetters } from './list-letters.ts';
import { withoutScraps } from './scraps.ts';
import { withNumbersReadAgain } from './numbers.ts';
import { withOneKind } from './one-kind.ts';
import { recognisedPage, typedText } from './page.ts';
import { piecesOf } from './pieces.ts';
import { darkened, dpiOf, evenLight, greyOf, type Drawn, type Grey } from './picture.ts';
import { withoutStrays } from './strays.ts';
import type { RawLine, RawWord, Tesseract } from './tesseract.ts';
import { unreadShare } from './unread.ts';
import { isOnItsSide, judged, UPRIGHT } from './upright.ts';

export interface PageToRead {
  /** Counted from 0. */
  readonly page: number;
  /** In points, as the page shows. */
  readonly size: readonly [width: number, height: number];
  readonly drawn: Drawn;
}

/** Of pale print the engine leaves out words here and there, so it is read again far sooner. */
const PALE_LIMIT = 0.06;

/**
 * So many pieces of ink no clean page has: 16,000 at most on 637 pages, and mostly under 7,000. Among more, the
 * engine makes words of the specks, and the time it takes for them grows without an end.
 */
const NOISY = 60_000;
/** Among so many nothing is read, and the engine may need an hour to find that out. Up to 134,000 it read a page. */
const MOST_PIECES = 250_000;

/** One of the two pictures of a page, and how many pieces of ink it has. */
interface Shown {
  readonly picture: Grey;
  readonly pieces: number;
}

interface Attempt {
  readonly slant: number;
  readonly lines: readonly RawLine[];
  readonly unread: number;
  /** Of the words, in dots on the level page. */
  readonly boxes: readonly Box[];
  readonly nothing?: NothingRead;
}

/**
 * Reads one page as it was drawn. Every page is straightened. Where much print was left out, it is read
 * once more with even light, and the attempt that left out less counts. The numbers of Arabic lines are
 * read a second time (docs/tools/recognition.md). What is too full of noise is not given to the engine. The lines of its tables are looked for only by whoever gives
 * the function for it (docs/tools/scan-to-excel.md).
 */
export function readPage(
  engine: Tesseract,
  { page, size, drawn }: PageToRead,
  language: string,
  linesOf?: typeof drawnLines,
): RecognisedPage {
  const { width, height } = drawn;
  const dpi = dpiOf(drawn, size);
  const grey = greyOf(drawn);
  const light = evenLight(grey, dpi);
  const dark = darkened(light, dpi);
  const even = dark ?? light;
  const shown = (picture: Grey): Shown => ({ picture, pieces: piecesOf(picture) });
  const attempt = ({ picture, pieces }: Shown): Attempt => {
    if (pieces > MOST_PIECES)
      return { slant: 0, lines: [], unread: 1, boxes: [], nothing: 'given-up' };
    const { slant, lines: all } = engine.read(picture, dpi, { isNoisy: pieces > NOISY });
    const { isText, nothing } = judged(engine, all, { picture, dpi, slant }, language);
    const lines = isText ? all.filter(runsAcross) : [];
    const boxes = lines
      .flatMap(({ words }) => words.filter(({ text }) => typedText(text) !== ''))
      .map(({ bbox }) => [bbox.x0, bbox.y0, bbox.x1, bbox.y1] as const);
    return {
      slant,
      lines,
      unread: unreadShare(even, { dpi, slant, boxes }),
      boxes,
      ...(nothing && { nothing }),
    };
  };
  const own = shown(grey);
  // Where the page is noisy, the cleaner picture comes first. Mostly the other one is not needed then.
  const cleaner = own.pieces > NOISY ? shown(even) : own;
  const isCleaner = cleaner.pieces < own.pieces;
  const first = attempt(isCleaner ? cleaner : own);
  const second =
    first.unread > (dark ? PALE_LIMIT : UNREAD_LIMIT)
      ? attempt(isCleaner ? own : shown(even))
      : first;
  const better = second.unread < first.unread ? second : first;
  const isGivenUp =
    better.lines.length === 0 && [first, second].some(({ nothing }) => nothing === 'given-up');
  const best: Attempt = isGivenUp ? { ...better, nothing: 'given-up' } : better;
  const isTurned =
    best.unread === 1 && best.nothing === undefined && isOnItsSide(engine, even, dpi);
  const nothing = isTurned ? 'turned' : best.nothing;
  const lines = withoutStrays(
    engine.canReadNumbers ? readAgain(engine, best, even, dpi) : best.lines,
  );
  const read = recognisedPage(lines, {
    page,
    size,
    picture: { width, height },
    slant: best.slant,
    unread: best.unread,
    language,
    ...(nothing && { nothing }),
  });
  if (linesOf === undefined || read.lines.length === 0) return read;
  const words = read.lines.flatMap((line) => line.words.map(({ box }) => box));
  const rules = linesOf(light, { size, dpi, slant: read.slant, words });
  // A line holds no words, so it is not among what is missing.
  const around = dpi / 24;
  const [across, down] = [width / size[0], height / size[1]];
  const covered = rules.map(([left, top, right, bottom]): Box => [
    left * across - around,
    top * down - around,
    right * across + around,
    bottom * down + around,
  ]);
  const boxes = [...best.boxes, ...covered];
  const unread = Math.min(read.unread, unreadShare(even, { dpi, slant: best.slant, boxes }));
  return { ...read, unread, drawnLines: rules };
}

/**
 * Everything that the Arabic data does not know: ٠ to ٩, then Latin letters, then what is left of the numbers
 * in 0 to 9, and at last «،». What is left of meaningless letters goes.
 */
export function readAgain(
  engine: Pick<Tesseract, 'readNumber' | 'readWords' | 'hasOneLanguage'>,
  { lines: all, slant }: Pick<Attempt, 'lines' | 'slant'>,
  picture: Grey,
  dpi: number,
): readonly RawLine[] {
  const everyWord = all.flatMap(({ words }) => words);
  const lines = all.map((line) => withoutSpecks(line, everyWord));
  digits ??= unpackedNet(digitWeights);
  const net = digits;
  const see: SeeDigits = (cut, line) => seenIn(net, stripOf(cut, line));
  const page = { picture, slant };
  const wordsOf = (some: readonly RawLine[]) => new Set(some.flatMap(({ words }) => words));
  const known = wordsOf(lines);
  const withDigits = withEasternNumbers(lines, page, see);
  const read = (cut: Grey) => engine.readWords(cut, dpi);
  const withLetters = withLatinWords(withDigits, page, { read, see }, (word) => !known.has(word));
  const withNumbers = withNumbersReadAgain(
    withLetters,
    page,
    (cut) => engine.readNumber(cut, dpi),
    (word) => !known.has(word),
  );
  const withCommas = withListLetters(withArabicCommas(withNumbers, page, see));
  // Who chose a second language says that its letters are there.
  return withOneKind(engine.hasOneLanguage ? withoutScraps(withCommas, page, see) : withCommas);
}
let digits: Net | undefined;

/**
 * The engine takes the dots of a letter in the line above for ١, and a piece of a word for a number inside
 * that word. No number stands so high, and none in another word.
 */
function withoutSpecks(line: RawLine, all: readonly RawWord[]): RawLine {
  const { baseline } = line;
  const tall = line.words.map(({ bbox }) => bbox.y1 - bbox.y0).toSorted((a, b) => a - b)[
    Math.floor(line.words.length / 2)
  ];
  const slope = (baseline.y1 - baseline.y0) / Math.max(1, baseline.x1 - baseline.x0);
  const words = line.words.filter((word) => {
    const { x0, y0, x1, y1 } = word.bbox;
    if (/\p{L}/u.test(typedText(word.text)) || !/\p{Nd}/u.test(word.text)) return true;
    const foot = baseline.y0 + slope * (x0 - baseline.x0);
    const isInside = all.some(
      ({ bbox }) =>
        bbox.x0 < x0 && bbox.x1 > x1 && bbox.y0 < (y0 + y1) / 2 && bbox.y1 > (y0 + y1) / 2,
    );
    return y1 > foot - 0.6 * (tall ?? 0) && !(isInside && word.confidence < UPRIGHT);
  });
  return words.length === line.words.length ? line : { ...line, words };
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
