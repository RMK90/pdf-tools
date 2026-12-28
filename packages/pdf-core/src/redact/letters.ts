import type * as mupdf from 'mupdf';
import { areaIn, overlaps, type Area } from './shapes.ts';
import { placeOf, THINNEST, thick, type Touchable } from './spots.ts';

/** A letter on a page, in points from the top left corner of the page as it is seen. */
export interface Letter {
  readonly text: string;
  /** What must not be under a mark: its ink, or for text without ink the core of its place. */
  readonly place: Area;
  /** A small area in its middle, which no other letter or line reaches into. */
  readonly middle: Area;
  /** Where the vowel marks that belong to it are. */
  readonly around?: Area;
  /** Its beginning, which is all that the engine knows of a letter that has no outline. */
  readonly start?: Area;
  /** For a vowel mark, which has no width of its own: its middle, on the line that it stands on. */
  readonly foot?: Point;
  /** What the engine takes for its place, for a letter with ink: touched there, it goes. */
  readonly touch?: Touchable;
}

type Point = readonly [x: number, y: number];
type Shares = Readonly<Record<'along' | 'across', readonly [from: number, to: number]>>;

/** Shares of the place of a letter, along the line and down across it. Lines overlap at the edges. */
const CORE: Shares = { along: [0.1, 0.9], across: [0.35, 0.65] };
const MIDDLE: Shares = { along: [0.3, 0.7], across: [0.45, 0.55] };
const AROUND: Shares = { along: [0, 1], across: [0.1, 1.05] };
const START: Shares = { along: [-0.02, 0.02], across: [0.35, 0.9] };
/** The middle of a glyph, in shares of its size above the line that it stands on. */
const HEIGHT = [0.2, 0.3] as const;
/** The engine adds a point to every side of what it measures, so it measures something large. */
const ZOOM = 100;

/**
 * Every letter that the page draws, whether it can be seen or not. The places that the engine gives
 * are as high as the line and reach into the lines above and below, and those of vowel marks are not
 * where they are drawn. So the ink of each glyph is asked for, and the place only counts without it.
 */
export function lettersOf(mu: typeof mupdf, page: mupdf.PDFPage): Letter[] {
  const letters: Letter[] = [];
  const text = page.toStructuredText('preserve-whitespace,ignore-actualtext,clip=no');
  try {
    text.walk({
      onChar(letter, _origin, _font, _size, quad) {
        const isMark = Math.hypot(quad[2] - quad[0], quad[3] - quad[1]) < THINNEST;
        if (isMark) return;
        const [place, middle, around] = [CORE, MIDDLE, AROUND].map((one) => part(quad, one));
        const start = part(quad, START);
        if (place && middle && around) letters.push({ text: letter, place, middle, around, start });
      },
    });
  } finally {
    text.destroy();
  }
  return [...letters, ...glyphsOf(mu, page)];
}

function glyphsOf(mu: typeof mupdf, page: mupdf.PDFPage): Letter[] {
  const glyphs: Letter[] = [];
  const onText = (run: mupdf.Text, matrix: mupdf.Matrix) => {
    run.walk({
      showGlyph(font, own, glyph, unicode) {
        const toPage = mu.Matrix.concat(own, matrix);
        const text = unicode > 0 ? String.fromCodePoint(unicode) : '\uFFFD';
        const width = font.advanceGlyph(glyph);
        const isMark = Math.abs(width) < 0.001;
        const ink = inkOf(mu, font, own, glyph, matrix);
        const origin: Point = [toPage[4], toPage[5]];
        // Other text without ink has its place in the line, which is known already.
        if (ink === undefined && !/\p{M}/u.test(text)) return;
        const middle = thick(areaIn([width * 0.3, HEIGHT[0], width * 0.7, HEIGHT[1]], toPage));
        glyphs.push({
          text,
          place: ink ?? (isMark ? thick([origin[0], origin[1], origin[0], origin[1]]) : middle),
          middle,
          ...(ink === undefined || isMark
            ? {}
            : { touch: { middle, place: placeOf(width, toPage), size: sizeOf(toPage) } }),
          ...(isMark ? { foot: footOf(ink, toPage) } : {}),
        });
      },
    });
  };
  const device = new mu.Device({
    fillText: onText,
    strokeText: (run, _stroke, matrix) => {
      onText(run, matrix);
    },
    clipText: onText,
    clipStrokeText: (run, _stroke, matrix) => {
      onText(run, matrix);
    },
    ignoreText: onText,
  });
  try {
    page.run(device, mu.Matrix.identity);
    device.close();
  } finally {
    device.destroy();
  }
  return glyphs;
}

const sizeOf = ([a, b, c, d]: mupdf.Matrix) => Math.sqrt(Math.abs(a * d - b * c));

/** Straight below the middle of the ink, seen from the line. */
function footOf(ink: Area | undefined, [a, b, , , e, f]: mupdf.Matrix): Point {
  const size = a * a + b * b;
  if (ink === undefined || size === 0) return [e, f];
  const [x, y] = [(ink[0] + ink[2]) / 2 - e, (ink[1] + ink[3]) / 2 - f];
  const along = (x * a + y * b) / size;
  return [e + along * a, f + along * b];
}

/** Undefined for a glyph that draws nothing. */
function inkOf(
  mu: typeof mupdf,
  font: mupdf.Font,
  own: mupdf.Matrix,
  glyph: number,
  matrix: mupdf.Matrix,
): Area | undefined {
  const alone = new mu.Text();
  try {
    alone.showGlyph(font, own, glyph, 0);
    const large = mu.Matrix.concat(matrix, mu.Matrix.scale(ZOOM, ZOOM));
    // The engine takes null for no stroke, which its types do not say.
    const [x0, y0, x1, y1] = alone.getBounds(null as unknown as mupdf.StrokeState, large);
    if (x1 <= x0 || y1 <= y0) return undefined;
    return [x0 / ZOOM, y0 / ZOOM, x1 / ZOOM, y1 / ZOOM];
  } finally {
    alone.destroy();
  }
}

/** How far a letter may reach into a mark, in points. Rounding, not reading. */
const ROUNDING = 0.05;
export const isUnder = ({ place }: Letter, mark: Area): boolean => overlaps(place, mark, ROUNDING);

/** The letters under a mark, with the vowel marks on them. */
export function lettersUnder(letters: readonly Letter[], mark: Area): Letter[] {
  const under = letters.filter((letter) => isUnder(letter, mark));
  const places = under.flatMap(({ around }) => (around === undefined ? [] : [around]));
  const isOn = ([x, y]: Point) =>
    places.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  const taken = new Set(under);
  const marks = letters.filter(
    (letter) => letter.foot !== undefined && !taken.has(letter) && isOn(letter.foot),
  );
  return [...under, ...marks];
}

function part([a, b, c, d, e, f, g, h]: mupdf.Quad, { along, across }: Shares): Area {
  const [ul, ur, ll, lr] = [
    [a, b],
    [c, d],
    [e, f],
    [g, h],
  ] as const;
  const between = (one: Point, other: Point, share: number): Point => [
    one[0] + (other[0] - one[0]) * share,
    one[1] + (other[1] - one[1]) * share,
  ];
  const points = along.flatMap((u) =>
    across.map((v) => between(between(ul, ur, u), between(ll, lr, u), v)),
  );
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return thick([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
}
