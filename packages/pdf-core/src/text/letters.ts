import type * as mupdf from 'mupdf';
import type { Letter } from '@pdf-tools/reading';

/** Every letter of a page, with its place. Letters outside of the page are left out. */
export function lettersOf(page: mupdf.Page): Letter[] {
  const letters: Letter[] = [];
  let isFirst = true;
  let turn = 0;
  const text = page.toStructuredText('preserve-whitespace,ignore-actualtext');
  try {
    text.walk({
      beginLine() {
        isFirst = true;
      },
      onChar(letter, origin, _font, size, quad) {
        const made = uprightLetter(letter, quad, origin, size, { isFirst, before: turn });
        turn = made.turn;
        letters.push(made);
        isFirst = false;
      },
    });
  } finally {
    text.destroy();
  }
  return letters;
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
  const hasWidth = Math.hypot(urx - ulx, ury - uly) > size * 0.01;
  const turn = hasWidth ? turnOf(urx - ulx, ury - uly) : isFirst ? 0 : before;
  const upright = (x: number, y: number) => turnedBy(-turn, x, y);
  const corners = [0, 2, 4, 6].map((at) => upright(quad[at] ?? 0, quad[at + 1] ?? 0));
  const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
  return {
    text,
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
    baseline: upright(origin[0], origin[1])[1],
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
