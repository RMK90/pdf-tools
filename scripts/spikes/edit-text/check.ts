import * as mupdf from 'mupdf';
import { Fonts } from '../../../packages/pdf-core/src/lines/font.ts';
import { isArabicWord, shapeNames } from './alphabets.ts';
import type { Changed } from './change.ts';
import type { PageWord } from './page-words.ts';
import { linesOf } from './page-words.ts';

/** What is found when the finished file is opened again. Nothing here comes from the code that changed it. */
export interface Verdict {
  /** Words of the page that went and came, as the engine reads them. */
  readonly gone: readonly string[];
  readonly come: readonly string[];
  /** The page says the old word once less, and the new one once more. */
  readonly isTextRight: boolean;
  /** Other pages that read differently. */
  readonly otherPages: number;
  /** Pixels that differ outside of the line, and inside. */
  readonly outside: number;
  readonly inside: number;
  /** Words of the content that still are the old one at the old place. */
  readonly oldAtPlace: number;
}

const SCALE = 2;
const OPTIONS = 'preserve-whitespace,ignore-actualtext';

export function opened(bytes: Uint8Array): mupdf.PDFDocument {
  return new mupdf.PDFDocument(bytes);
}

function wordsOn(document: mupdf.PDFDocument, at: number): Map<string, number> {
  const words = new Map<string, number>();
  const page = document.loadPage(at);
  const text = page.toStructuredText(OPTIONS);
  for (const word of text.asText().normalize('NFKC').split(/\s+/))
    if (word !== '') words.set(word, (words.get(word) ?? 0) + 1);
  text.destroy();
  page.destroy();
  return words;
}

const missing = (from: ReadonlyMap<string, number>, other: ReadonlyMap<string, number>) =>
  [...from].flatMap(([word, count]) =>
    Array.from({ length: Math.max(0, count - (other.get(word) ?? 0)) }, () => word),
  );

export function pictureOf(document: mupdf.PDFDocument, at: number, scale = SCALE) {
  const page = document.loadPage(at);
  const pixmap = page.toPixmap(
    mupdf.Matrix.scale(scale, scale),
    mupdf.ColorSpace.DeviceRGB,
    false,
    true,
  );
  const transform = page.getTransform();
  page.destroy();
  return { pixmap, transform };
}

/** The line in the picture: left, top, right, bottom. */
export function areaOf(
  { from, to }: Pick<Changed, 'from' | 'to'>,
  { line }: PageWord,
  [a, b, c, d, e, f]: mupdf.Matrix,
  scale: number,
  room = 0,
): [number, number, number, number] {
  const angle = (line.turn * Math.PI) / 180;
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  const corners = [from - room, to + room].flatMap((along) =>
    [line.across - line.size * 0.6 - room, line.across + line.size * 1.15 + room].map((across) => {
      const [x, y] = [along * ux - across * uy, along * uy + across * ux];
      return [(a * x + c * y + e) * scale, (b * x + d * y + f) * scale] as const;
    }),
  );
  const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
  return [
    Math.floor(Math.min(...xs)) - 2,
    Math.floor(Math.min(...ys)) - 2,
    Math.ceil(Math.max(...xs)) + 2,
    Math.ceil(Math.max(...ys)) + 2,
  ];
}

export function judge(
  before: mupdf.PDFDocument,
  after: mupdf.PDFDocument,
  at: number,
  word: PageWord,
  to: string,
  changed: Changed,
  others: readonly number[],
): Verdict {
  const [old, now] = [wordsOn(before, at), wordsOn(after, at)];
  const [gone, come] = [missing(old, now), missing(now, old)];
  // Signs beside a word, such as a comma, belong to it for the engine.
  // It also turns some pairs of Arabic letters round, so for those only the letters count.
  const sorted = (word: string) => Array.from(word).sort().join('');
  const holds = (words: readonly string[], one: string) =>
    words.join(' ').includes(one) ||
    (isArabicWord(one) && words.some((word) => sorted(word) === sorted(one)));
  const isAlike = word.text === to || !holds(come, word.text);
  const pictures = [pictureOf(before, at), pictureOf(after, at)] as const;
  const [x0, y0, x1, y1] = areaOf(changed, word, pictures[0].transform, SCALE);
  const [one, two] = pictures.map(({ pixmap }) => pixmap.getPixels());
  const [width, height, stride] = [
    pictures[0].pixmap.getWidth(),
    pictures[0].pixmap.getHeight(),
    pictures[0].pixmap.getStride(),
  ];
  const [left, top] = [pictures[0].pixmap.getX(), pictures[0].pixmap.getY()];
  let [outside, inside] = [0, 0];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const place = y * stride + x * 3;
      let differs = false;
      for (let by = 0; by < 3; by++)
        if (Math.abs((one?.[place + by] ?? 0) - (two?.[place + by] ?? 0)) > 8) differs = true;
      if (!differs) continue;
      const [px, py] = [x + left, y + top];
      if (px >= x0 && px < x1 && py >= y0 && py < y1) inside++;
      else outside++;
    }
  for (const { pixmap } of pictures) pixmap.destroy();
  const oldAtPlace = linesOf(after.findPage(at), new Fonts(mupdf, shapeNames))
    .filter(
      (line) => Math.abs(line.across - word.line.across) < 0.5 && line.turn === word.line.turn,
    )
    .flatMap(({ words }) => words)
    .filter(
      ({ text, from }) => text === word.text && Math.abs(from - word.from) < word.line.size,
    ).length;
  return {
    gone,
    come,
    // Where the engine did not read the old word before, only the new one can be asked for.
    isTextRight:
      holds(come, to) &&
      (word.text.includes('\uFFFD') ||
        !holds([...old.keys()], word.text) ||
        (holds(gone, word.text) && isAlike)),
    otherPages: others.filter((page) => {
      const [a, b] = [wordsOn(before, page), wordsOn(after, page)];
      return missing(a, b).length + missing(b, a).length > 0;
    }).length,
    outside,
    inside,
    oldAtPlace,
  };
}
