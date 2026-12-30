import { readPage, type RecognisedPage, type RecognisedWord } from '@pdf-tools/reading';
import type * as mupdf from 'mupdf';
import { lettersOf } from '../text/letters.ts';

/**
 * Whether the finished file says on a page what was recognised there. It asks the engine which letters the
 * file has and where, and knows nothing of how they were written: it shares no code with "write.ts",
 * "as-seen.ts" and "font.ts".
 */
export function saysWhatWasRead(
  mu: typeof mupdf,
  before: mupdf.PDFPage,
  after: mupdf.PDFPage,
  read: RecognisedPage,
): boolean {
  const own = signsOf(mu, before, read);
  const layer = without(signsOf(mu, after, read), own);
  const runs = runsOf(layer);
  const size = read.lines.map(({ box }) => box[3] - box[1]);
  for (const [at, { words }] of read.lines.entries())
    for (const word of words) {
      const there = runs.filter((run) => isAt(run, word, size[at] ?? 0));
      const one = there.find((run) => says(run, word.text));
      // A number with a percent sign may be written in parts that lie over each other.
      const found =
        one !== undefined ? [one] : isShare(word) && says(there.flat(), word.text) ? there : [];
      for (const run of found) runs.splice(runs.indexOf(run), 1);
      // A word that is not in the layer is one that the page writes itself.
      if (found.length === 0 && !own.some((sign) => isIn(sign, word))) return false;
    }
  return runs.length === 0 && isReadable(after, read);
}

/** A sign of a page, on the level page of what was recognised. */
interface Sign {
  readonly text: string;
  /** Where it begins, on the line. */
  readonly x: number;
  readonly y: number;
  /** Where the next one would begin. */
  readonly end: number;
}
type Run = readonly Sign[];

/** Every sign that the page writes, seen or not, in the order of the file. */
function signsOf(mu: typeof mupdf, page: mupdf.PDFPage, read: RecognisedPage): Sign[] {
  const [left, top, right, bottom] = page.getBounds();
  const [wide, high] = [read.width / (right - left), read.height / (bottom - top)];
  const angle = (-read.slant * Math.PI) / 180;
  const signs: Sign[] = [];
  const onText = (text: mupdf.Text, matrix: mupdf.Matrix) => {
    text.walk({
      showGlyph(font, own, glyph, unicode) {
        const [a, b, , , e, f] = mu.Matrix.concat(own, matrix);
        const across = (e - left) * wide - read.width / 2;
        const down = (f - top) * high - read.height / 2;
        const x = across * Math.cos(angle) - down * Math.sin(angle) + read.width / 2;
        const y = across * Math.sin(angle) + down * Math.cos(angle) + read.height / 2;
        const width = glyph < 0 ? 0 : font.advanceGlyph(glyph) * Math.hypot(a * wide, b * high);
        signs.push({ text: String.fromCodePoint(Math.max(unicode, 0)), x, y, end: x + width });
      },
    });
  };
  const device = new mu.Device({
    fillText: onText,
    strokeText: (text, _stroke, matrix) => {
      onText(text, matrix);
    },
    clipText: onText,
    clipStrokeText: (text, _stroke, matrix) => {
      onText(text, matrix);
    },
    ignoreText: onText,
  });
  try {
    page.runPageContents(device, mu.Matrix.identity);
    device.close();
  } finally {
    device.destroy();
  }
  return signs;
}

/** What is new in a page. */
function without(signs: readonly Sign[], own: readonly Sign[]): Sign[] {
  const keyOf = ({ text, x, y }: Sign) => `${text} ${x.toFixed(1)} ${y.toFixed(1)}`;
  const known = new Map<string, number>();
  for (const sign of own) known.set(keyOf(sign), (known.get(keyOf(sign)) ?? 0) + 1);
  return signs.filter((sign) => {
    const count = known.get(keyOf(sign)) ?? 0;
    known.set(keyOf(sign), count - 1);
    return count <= 0;
  });
}

const isShare = ({ text }: RecognisedWord) => /\p{Nd}[%٪]/u.test(text);

/**
 * The signs between two spaces. A percent sign can stand before its number in the file and over it on the
 * page. Then no space may come after the number, so there a run also ends where the next sign begins afar.
 */
function runsOf(signs: readonly Sign[]): Run[] {
  const runs: Sign[][] = [[]];
  let last: Sign | undefined;
  for (const sign of signs) {
    const [before, own] = runs.slice(-2);
    const isOver = own !== undefined && own.length > 0 && /[%٪]/.test(before?.at(-1)?.text ?? '');
    const isAfar = last !== undefined && Math.hypot(sign.x - last.end, sign.y - last.y) > HAIR;
    if (sign.text.trim() === '' || (isOver && isAfar)) runs.push([]);
    if (sign.text.trim() !== '') runs.at(-1)?.push(sign);
    last = sign;
  }
  return runs.filter((run) => run.length > 0);
}

/** How far a run may stand from its word: in points, and above and below it in heights of the line. */
const [HAIR, HIGH, LOW] = [1.5, 0.5, 0.9];
/** A word may stand level on a page that leans, by so much for each point of its width: up to 5.7 degrees. */
const MOST_LEAN = 0.1;

function isAt(run: Run, { box: [left, top, right, bottom] }: RecognisedWord, height: number) {
  const [from, to] = [Math.min(...run.map(({ x }) => x)), Math.max(...run.map(({ end }) => end))];
  const [y, last] = [run[0]?.y ?? 0, run.at(-1)?.y ?? 0];
  // A word that is hardly wider than a line got a little width of its own.
  const wide = Math.max(right, left + height * 0.2) + HAIR;
  const lean = ((to - from) * MOST_LEAN) / 2 + HAIR;
  const isBeside = y >= top - height * HIGH - lean && y <= bottom + height * LOW + lean;
  const isLevel = Math.abs(last - y) <= (to - from) * MOST_LEAN + HAIR;
  return from >= left - HAIR && to <= wide && isBeside && isLevel;
}

const isIn = ({ x, y, end }: Sign, { box: [left, top, right, bottom] }: RecognisedWord) =>
  end >= left - HAIR && x <= right + HAIR && y >= top - HAIR && y <= bottom + (bottom - top) / 2;

/**
 * Whether a run has the letters of a word, each once, and as the eye meets them: a piece in Arabic or
 * Hebrew letters from the right, and a piece in others, or a number, from the left. Where the pieces of a
 * mixed word stand depends on its line, so that is left to "isReadable".
 */
function says(run: Run, word: string): boolean {
  const seen = run.map(({ text }) => text).join('');
  const letters = (text: string) => Array.from(text, unturned).sort().join('');
  if (letters(seen) !== letters(word)) return false;
  return (word.match(PIECES) ?? []).every((piece) =>
    seen.includes(FROM_RIGHT.test(piece) ? Array.from(piece).reverse().join('') : piece),
  );
}

/** Letters alone: the digits of Arabic belong to its script too, and run from the left. */
const FROM_RIGHT = /(?=\p{L})[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const PIECES =
  /(?:(?=[\p{Script=Arabic}\p{Script=Hebrew}])\p{L}\p{M}*)+|(?:(?![\p{Script=Arabic}\p{Script=Hebrew}])\p{L}\p{M}*)+|[0-9]+|[٠-٩]+|[۰-۹]+/gu;

/** Brackets are turned round in Arabic. Here both of a pair count as one. */
const TURNED = new Map(['()', '[]', '{}', '<>', '«»', '‹›'].map(([a, b]) => [b, a]));
const unturned = (letter: string) => TURNED.get(letter) ?? letter;

/** Pages with fewer words say too little about the whole. */
const LEAST_WORDS = 20;
/** Share of the words that "pdf-to-text" has to find. See docs/tools/text-layer.md for what it does find. */
const READABLE = 0.5;

/** Whether a reader finds the words again on the whole page, by the rules of "pdf-to-text". */
function isReadable(page: mupdf.PDFPage, { lines }: RecognisedPage): boolean {
  const { wanted, found } = wordsFound(
    page,
    lines.flatMap(({ words }) => words.map(({ text }) => text)),
  );
  return wanted < LEAST_WORDS || found >= wanted * READABLE;
}

/** How many of these words our own reader finds on a page, each as often as it is there. */
export function wordsFound(page: mupdf.PDFPage, words: readonly string[]) {
  const there = new Map<string, number>();
  for (const { cells } of readPage(lettersOf(page)).lines)
    for (const { text } of cells.flat()) there.set(plain(text), (there.get(plain(text)) ?? 0) + 1);
  const found = words.filter((word) => {
    const count = there.get(plain(word)) ?? 0;
    there.set(plain(word), count - 1);
    return count > 0;
  });
  return { wanted: words.length, found: found.length };
}

/** Letters and digits. The reader chooses among letters that look alike, and may leave a mark behind. */
const plain = (word: string) =>
  word
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .replaceAll('ی', 'ي')
    .replaceAll('ک', 'ك')
    .replace(/[ھہە]/g, 'ه');
