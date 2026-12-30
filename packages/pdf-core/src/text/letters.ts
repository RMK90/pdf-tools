import type * as mupdf from 'mupdf';
import type { Letter } from '@pdf-tools/reading';
import { drawnOnce } from './drawn-twice.ts';
import { withLabels } from './labels.ts';

export interface Drawn {
  readonly text: string;
  readonly quad: readonly number[];
  readonly origin: readonly [number, number];
  readonly size: number;
}

/**
 * Every letter of a page, with its place. Letters outside of the page are left out. Labels for copying are
 * left aside, and a text that is drawn twice comes twice, so this is what the tables of the fonts say, and
 * what is left of a page once they are gone.
 */
export const lettersOf = (page: mupdf.Page): Letter[] => drawnLines(page).flatMap(lettersOfLine);

/**
 * The same for people: a label names the letters of which no table says anything, and a text that is drawn
 * twice to look bold comes once.
 */
export const namedLettersOf = (mu: typeof mupdf, page: mupdf.PDFPage): Letter[] =>
  drawnOnce(withLabels(mu, page, drawnLines(page)).flatMap(lettersOfLine));

function drawnLines(page: mupdf.Page): Drawn[][] {
  const lines: Drawn[][] = [];
  const text = page.toStructuredText('preserve-whitespace,ignore-actualtext');
  try {
    text.walk({
      beginLine() {
        lines.push([]);
      },
      onChar(letter, [x, y], _font, size, quad) {
        lines.at(-1)?.push({ text: letter, quad, origin: [x, y], size });
      },
    });
  } finally {
    text.destroy();
  }
  return lines;
}

export function lettersOfLine(line: readonly Drawn[]): Letter[] {
  // A letter without width has no direction. It takes that of the one before, and the first of a line,
  // such as a letter that shares its shape with the next, that of the one after.
  const known = line.find(({ quad, size }) => hasWidth(quad, size));
  let before =
    known === undefined
      ? 0
      : uprightLetter('', known.quad, known.origin, known.size, { isFirst: true, before: 0 }).turn;
  return line.map(({ text, quad, origin, size }, at) => {
    const made = uprightLetter(text, quad, origin, size, { isFirst: false, before });
    before = made.turn;
    return { ...made, isFirst: at === 0 };
  });
}

function hasWidth([ulx = 0, uly = 0, urx = 0, ury = 0]: readonly number[], size: number): boolean {
  // Most text is level, and this is asked for every letter.
  const width = ury === uly ? Math.abs(urx - ulx) : Math.hypot(urx - ulx, ury - uly);
  return width > size * 0.01;
}

/** A letter from the corners of its place: upper left, upper right, lower left, lower right. */
export function uprightLetter(
  text: string,
  quad: readonly number[],
  origin: readonly [number, number],
  size: number,
  { isFirst, before }: { readonly isFirst: boolean; readonly before: number },
): Letter {
  const [ulx = 0, uly = 0, urx = 0, ury = 0] = quad;
  // A letter without width has no direction, so it takes that of the one before.
  const turn = hasWidth(quad, size) ? turnOf(urx - ulx, ury - uly) : isFirst ? 0 : before;
  const place = turn === 0 ? quad : quad.flatMap(turnedPoint(turn));
  const baseline = turn === 0 ? origin[1] : turnedBy(-turn, origin[0], origin[1])[1];
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0, x2 = 0, y2 = 0, x3 = 0, y3 = 0] = place;
  // A page can slant letters, and then their corners reach over the letters beside them. They follow each
  // other on the line that they stand on, so that is where their sides are measured.
  const [first, second] = [sideAt(baseline, x0, y0, x2, y2), sideAt(baseline, x1, y1, x3, y3)];
  return {
    text,
    left: Math.min(first, second),
    right: Math.max(first, second),
    top: Math.min(y0, y1, y2, y3),
    bottom: Math.max(y0, y1, y2, y3),
    baseline,
    size,
    turn,
    isFirst,
  };
}

/** For the corners of a place in one list, x and y in turn. */
const turnedPoint = (turn: number) => (x: number, at: number, quad: readonly number[]) =>
  at % 2 === 0 ? turnedBy(-turn, x, quad[at + 1] ?? 0) : [];

/** Where the line from an upper corner to the lower one crosses the baseline. */
function sideAt(baseline: number, above: number, top: number, below: number, bottom: number) {
  const share = Math.abs(bottom - top) < 1e-6 ? 0 : (baseline - top) / (bottom - top);
  return above + (below - above) * Math.min(1, Math.max(0, share));
}

/** In whole degrees. A page that was scanned a little askew counts as straight. */
function turnOf(x: number, y: number): number {
  if (y === 0 && x > 0) return 0;
  const degrees = Math.round((Math.atan2(y, x) * 180) / Math.PI);
  const quarter = Math.round(degrees / 90) * 90;
  const turn = Math.abs(degrees - quarter) <= 2 ? quarter : degrees;
  // Also turns -0 into 0, and -180 into 180.
  return turn === 0 ? 0 : turn === -180 ? 180 : turn;
}

function turnedBy(degrees: number, x: number, y: number): readonly [number, number] {
  const angle = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [x * cos - y * sin, x * sin + y * cos];
}
