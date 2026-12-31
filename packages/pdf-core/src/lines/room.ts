import type * as mupdf from 'mupdf';
import { areaIn, type Area, type Six } from '../redact/shapes.ts';
import { itemsOf } from '../redact/walk.ts';
import type { PageLine } from './page-lines.ts';

export interface Room {
  readonly left: number;
  readonly right: number;
}

/** Pixels for one unit of the page. */
const SCALE = 3;
/** What is this different beside its neighbour can be seen. */
const VISIBLE = 24;
/** Shares of the size: how high letters reach, and what stays free beside a rule and beside other words. */
const [LOW, HIGH, START, RULE, WORDS] = [0.22, 0.8, 0.08, 0.3, 1];

/** From the units of the page to a line that goes to the right: along it, and down across it. */
export function alongLine({ turn }: Pick<PageLine, 'turn'>): Six {
  const angle = (turn * Math.PI) / 180;
  const [ux, uy] = [Math.round(Math.cos(angle)), Math.round(Math.sin(angle))];
  return [ux, uy, uy, -ux, 0, 0];
}

/** How far a line can grow on each side before it meets something. */
export function roomOf(
  mu: typeof mupdf,
  page: mupdf.PDFPage,
  line: PageLine,
  lines: readonly PageLine[],
  /** The part of the page that is seen, in its units. */
  shown: Area,
): Room {
  const toLine = alongLine(line);
  const [pageLeft, , pageRight] = areaIn(shown, toLine);
  const like = lines.filter(({ turn }) => turn === line.turn);
  // Text keeps the margins of the page: where other lines end, or as much as there is on the other side.
  const margin = Math.max(Math.min(...like.map(({ left }) => left)) - pageLeft, line.size);
  const far = Math.max(...like.map(({ right }) => right));
  let left = Math.max(pageLeft + margin, pageLeft);
  let right = Math.max(far, pageRight - Math.max(margin, line.size));
  right = Math.min(right, pageRight);
  for (const { glyph } of [line.letters[0], line.letters.at(-1)].filter(
    (one) => one !== undefined,
  )) {
    const { clip } = glyph.show;
    if (clip === undefined) continue;
    const [from, , to] = areaIn(clip, toLine);
    left = Math.max(left, from);
    right = Math.min(right, to);
  }
  const block = (from: number, to: number, gap: number) => {
    if (from >= line.right - gap / 2) right = Math.min(right, from - gap);
    else if (to <= line.left + gap / 2) left = Math.max(left, to + gap);
  };
  for (const other of like)
    if (other !== line && Math.abs(other.across - line.across) < line.size * 0.9)
      block(other.left, other.right, line.size * WORDS);
  // A field that is empty shows nothing.
  for (const note of itemsOf(page.getObject().get('Annots'))) {
    if (note.get('Subtype').toString() !== '/Widget') continue;
    const [a = 0, b = 0, c = 0, d = 0] = itemsOf(note.get('Rect')).map((one) =>
      one.isNumber() ? one.asNumber() : 0,
    );
    const [from, top, to, bottom] = areaIn([a, b, c, d], toLine);
    if (bottom > -line.across - line.size * HIGH && top < -line.across + line.size * LOW)
      block(from, to, line.size * RULE);
  }
  const free = freeAround(mu, page, line, [pageLeft, pageRight]);
  return {
    left: Math.max(0, Math.min(line.left - left, free.left)),
    right: Math.max(0, Math.min(right - line.right, free.right)),
  };
}

/** By the picture of the page: from each end of the line until something changes. */
function freeAround(
  mu: typeof mupdf,
  page: mupdf.PDFPage,
  line: PageLine,
  [pageLeft, pageRight]: readonly [number, number],
): Room {
  const toUser = mu.Matrix.invert(page.getTransform());
  const [x0, y0] = [pageLeft, -line.across - line.size * HIGH];
  const matrix = mu.Matrix.concat(mu.Matrix.concat(toUser, [...alongLine(line)] as mupdf.Matrix), [
    SCALE,
    0,
    0,
    SCALE,
    -x0 * SCALE,
    -y0 * SCALE,
  ]);
  const width = Math.max(1, Math.ceil((pageRight - pageLeft) * SCALE));
  const height = Math.max(1, Math.ceil(line.size * (HIGH + LOW) * SCALE));
  const pixmap = new mu.Pixmap(mu.ColorSpace.DeviceRGB, [0, 0, width, height], false);
  const device = new mu.DrawDevice(mu.Matrix.identity, pixmap);
  try {
    pixmap.clear(255);
    page.run(device, matrix);
    device.close();
    const [stride, pixels] = [pixmap.getStride(), pixmap.getPixels()];
    const isLike = (x: number, other: number) => {
      for (let y = 0; y < height; y++)
        for (let colour = 0; colour < 3; colour++) {
          const [one, two] = [x, other].map((at) => pixels[y * stride + at * 3 + colour] ?? 0);
          if (Math.abs((one ?? 0) - (two ?? 0)) > VISIBLE) return false;
        }
      return true;
    };
    const go = (from: number, step: 1 | -1) => {
      let x = Math.min(width - 1, Math.max(0, from));
      const start = x;
      while (x + step >= 0 && x + step < width && isLike(x + step, x)) x += step;
      const isFree = x + step < 0 || x + step >= width;
      const reached = Math.abs(x - start) / SCALE + line.size * START;
      return isFree ? reached : reached - line.size * RULE;
    };
    return {
      left: go(Math.floor((line.left - x0 - line.size * START) * SCALE), -1),
      right: go(Math.ceil((line.right - x0 + line.size * START) * SCALE), 1),
    };
  } finally {
    device.destroy();
    pixmap.destroy();
  }
}
