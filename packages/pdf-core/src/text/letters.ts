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
  return Math.hypot(urx - ulx, ury - uly) > size * 0.01;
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
  const upright = (x: number, y: number) => turnedBy(-turn, x, y);
  const corners = [0, 2, 4, 6].map((at) => upright(quad[at] ?? 0, quad[at + 1] ?? 0));
  const ys = corners.map(([, y]) => y);
  const baseline = upright(origin[0], origin[1])[1];
  // A page can slant letters, and then their corners reach over the letters beside them. They follow each
  // other on the line that they stand on, so that is where their sides are measured.
  const sides = [0, 1].map((side) => {
    const [[above, top], [below, bottom]] = [corners[side] ?? [0, 0], corners[side + 2] ?? [0, 0]];
    const share = Math.abs(bottom - top) < 1e-6 ? 0 : (baseline - top) / (bottom - top);
    return above + (below - above) * Math.min(1, Math.max(0, share));
  });
  return {
    text,
    left: Math.min(...sides),
    right: Math.max(...sides),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
    baseline,
    size,
    turn,
    isFirst,
  };
}

/** In whole degrees. A page that was scanned a little askew counts as straight. */
function turnOf(x: number, y: number): number {
  const degrees = Math.round((Math.atan2(y, x) * 180) / Math.PI);
  const quarter = Math.round(degrees / 90) * 90;
  const turn = Math.abs(degrees - quarter) <= 2 ? quarter : degrees;
  // Also turns -0 into 0, and -180 into 180.
  return turn === 0 ? 0 : turn === -180 ? 180 : turn;
}

function turnedBy(degrees: number, x: number, y: number): readonly [number, number] {
  if (degrees === 0) return [x, y];
  const angle = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [x * cos - y * sin, x * sin + y * cos];
}
