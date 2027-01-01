import type * as mupdf from 'mupdf';
import type { PageFont } from './font.ts';
import type { OwnFont } from './own-fonts.ts';

/**
 * Which font of ours looks like one of the file. Nothing is taken from its name: the engine draws the letters that
 * the file has in both, and the ink is compared (docs/tools/edit-pdf-line.md, "A font of ours").
 */
export interface Near {
  readonly own: OwnFont;
  /** Of the size of the letters in the file. */
  readonly size: number;
  /** How wide the letters are set: 1 is as the font was made. */
  readonly stretch: number;
}

/** How far a font of ours is from one of the file. */
export interface Likeness extends Near {
  /** The share of the ink that is not at the same place: 0 is the same font. */
  readonly apart: number;
  /** The same for the one letter that is least alike. */
  readonly worst: number;
  /** How much ink it has for 1 of the other: more than that is bolder. */
  readonly ink: number;
  /** How wide its stems stand for 1 of the other, 1 where no letter tells: with serifs they stand wider. */
  readonly feet: number;
  /** Each letter is as wide as in the other, as in a font that was drawn to take its place. */
  readonly isSameWidth: boolean;
}

/**
 * More than this can be seen between two lines. Found by looking at the fonts that offices use, each above its
 * nearest of ours (scripts/fonts/near.ts). One with the same widths may differ a little more, since the line keeps
 * its rhythm.
 */
const MOST_APART = 0.15;
const MOST_APART_SAME_WIDTH = 0.17;
const INK = [0.85, 1.18] as const;
const FEET = [0.8, 1.25] as const;
/** Letters that stand on stems alone. */
const ON_STEMS = 'fhikmnrFHIKMNPTY';
/** How much the size and the width may be fitted. */
const [SMALLEST, LARGEST] = [0.92, 1.08];
/** With fewer letters, two fonts can be alike by chance. */
const LEAST_LETTERS = 4;
const MOST_LETTERS = 40;
/** The letters of a page most often, so those that are seen. */
const USUAL = 'aeinorstldcumhgpbfvykwxzjqAEMSRBDTNLPCIGHKOUFVWYZJQX0123456789';

/** Pixels: the size of a letter, its place in its cell, and the cell. */
const [SIZE, LEFT, FOOT, WIDE, HIGH] = [40, 14, 46, 74, 62];
/** Widths that differ by less, in thousandths of the size, are the same. */
const SAME_WIDTH = 3;
const NOTHING = 0.015;

const isIn = (value: number, [from, to]: readonly [number, number]) => value >= from && value <= to;
export const isNear = ({ apart, ink, feet, isSameWidth }: Likeness): boolean =>
  apart <= (isSameWidth ? MOST_APART_SAME_WIDTH : MOST_APART) && isIn(ink, INK) && isIn(feet, FEET);

/** The letters that two fonts are compared by, with their numbers in the font of the file. */
export function samplesOf(codes: ReadonlyMap<string, number>): (readonly [string, number])[] {
  const others = [...codes.keys()].filter(
    (letter) => !USUAL.includes(letter) && /^[\p{L}\p{N}]$/u.test(letter),
  );
  return [...Array.from(USUAL), ...others]
    .flatMap((letter) => {
      const code = codes.get(letter);
      return code === undefined ? [] : [[letter, code] as const];
    })
    .slice(0, MOST_LETTERS);
}

/** All fonts of ours that have the letters, the nearest first. */
export function likenesses(
  mu: typeof mupdf,
  font: PageFont,
  codes: ReadonlyMap<string, number>,
  own: readonly OwnFont[],
): Likeness[] {
  const samples = samplesOf(codes);
  if (samples.length < LEAST_LETTERS) return [];
  const widths = samples.map(([, code]) => font.widthOf(code));
  const inFile = drawnInFile(
    mu,
    font,
    samples.map(([, code]) => code),
  ).map(measured);
  // A font that the engine cannot draw says nothing of how it looks.
  if (inFile.filter(({ ink }) => ink > 0).length < samples.length) return [];
  const soft = inFile.map(softened);
  return own
    .flatMap((one): Likeness[] => {
      const glyphs = samples.map(([letter]) =>
        one.font.encodeCharacter(letter.codePointAt(0) ?? 0),
      );
      if (glyphs.includes(0)) return [];
      const first = drawnInOwn(mu, one, glyphs, {
        size: 1,
        stretch: one.stretch,
        by: 0,
        isSameWidth: false,
      }).map(measured);
      const fit = fitted(one, widths, glyphs, inFile, first);
      if (fit === undefined) return [];
      const second = drawnInOwn(mu, one, glyphs, fit).map(measured);
      const apart = second.map((letter, at) => apartOf(soft[at], softened(letter)));
      const stems = second.flatMap((letter, at) => {
        const other = inFile[at];
        return other !== undefined && ON_STEMS.includes(samples[at]?.[0] ?? ' ')
          ? [[letter.foot, other.foot] as const]
          : [];
      });
      const feet = [0, 1].map((of) => stems.reduce((sum, pair) => sum + (pair[of] ?? 0), 0));
      const all = (letters: readonly Measured[]) => letters.reduce((sum, { ink }) => sum + ink, 0);
      return [
        {
          ...{ own: one, size: fit.size, stretch: fit.stretch },
          apart: apart.reduce((sum, share) => sum + share, 0) / apart.length,
          worst: Math.max(...apart),
          ink: all(second) / all(inFile),
          feet: stems.length === 0 ? 1 : (feet[0] ?? 0) / (feet[1] ?? 1),
          isSameWidth: fit.isSameWidth,
        },
      ];
    })
    .sort((a, b) => a.apart - b.apart);
}

/** Undefined where no font of ours looks like it. */
export const nearestOf = (...from: Parameters<typeof likenesses>): Near | undefined =>
  likenesses(...from).find(isNear);

interface Fit {
  readonly size: number;
  readonly stretch: number;
  /** How far the letters stand to the right, in pixels. Slanted ones turn around different points. */
  readonly by: number;
  readonly isSameWidth: boolean;
}

/** The size by how high the letters are, then the width by how far they go. */
function fitted(
  { font, stretch: made }: OwnFont,
  widths: readonly number[],
  glyphs: readonly number[],
  inFile: readonly Measured[],
  first: readonly Measured[],
): Fit | undefined {
  const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);
  const heights = [inFile, first].map((letters) => sum(letters.map(({ height }) => height)));
  const wanted = (heights[0] ?? 0) / (heights[1] ?? 1);
  const size = Math.abs(wanted - 1) < NOTHING ? 1 : Math.min(LARGEST, Math.max(SMALLEST, wanted));
  const own = glyphs.map((glyph) => font.advanceGlyph(glyph) * 1000 * made);
  const isSameWidth =
    sum(own.map((width, at) => Math.abs(width - (widths[at] ?? 0)))) / own.length < SAME_WIDTH;
  const share = isSameWidth ? 1 / size : sum(widths) / sum(own) / size;
  // Letters so much wider or narrower are another font.
  if (share < SMALLEST - 0.02 || share > LARGEST + 0.02) return undefined;
  const stretch = (Math.abs(share - 1) < NOTHING && !isSameWidth ? 1 : share) * made;
  const middles = first.map(
    ({ middle }, at) => (inFile[at]?.middle ?? 0) - middle * size * (stretch / made),
  );
  const by = Math.min(3, Math.max(-3, sum(middles) / middles.length));
  return { size, stretch, by, isSameWidth };
}

/** A letter in its cell: how dark each pixel is. */
interface Measured {
  readonly pixels: Float32Array;
  readonly ink: number;
  readonly height: number;
  /** Of its ink, to the right of where the letter begins. */
  readonly middle: number;
  /** How much ink its lowest part has for 1 of the part above. */
  readonly foot: number;
}

function measured(pixels: Float32Array): Measured {
  let [ink, across, top, bottom] = [0, 0, HIGH, 0];
  const rows: number[] = [];
  for (let y = 0; y < HIGH; y++) {
    let row = 0;
    for (let x = 0; x < WIDE; x++) {
      const own = pixels[y * WIDE + x] ?? 0;
      row += own;
      across += own * (x - LEFT);
    }
    ink += row;
    rows.push(row);
    if (row < 1) continue;
    top = Math.min(top, y);
    bottom = y + 1;
  }
  const part = (from: number, to: number) =>
    rows.slice(FOOT - from, FOOT - to).reduce((sum, row) => sum + row, 0) / (from - to);
  return {
    ...{ pixels, ink, height: Math.max(0, bottom - top) },
    middle: ink === 0 ? 0 : across / ink,
    foot: part(2, 0) / Math.max(1, part(9, 5)),
  };
}

/** Each pixel with those around it, so that an edge that is a hair off is not another letter. */
function softened({ pixels }: Measured): Float32Array {
  const soft = new Float32Array(pixels.length);
  for (let y = 1; y < HIGH - 1; y++)
    for (let x = 1; x < WIDE - 1; x++) {
      let sum = 0;
      for (let row = -WIDE; row <= WIDE; row += WIDE)
        for (let by = -1; by <= 1; by++) sum += pixels[y * WIDE + x + row + by] ?? 0;
      soft[y * WIDE + x] = sum / 9;
    }
  return soft;
}

function apartOf(one: Float32Array | undefined, other: Float32Array): number {
  let [apart, all] = [0, 0];
  for (const [at, value] of other.entries()) {
    const own = one?.[at] ?? 0;
    apart += Math.abs(own - value);
    all += own + value;
  }
  return all === 0 ? 1 : apart / all;
}

/** Draws something in a row of cells, and cuts the cells apart. */
function cells(
  mu: typeof mupdf,
  count: number,
  draw: (device: mupdf.DrawDevice) => void,
): Float32Array[] {
  const width = count * WIDE;
  const pixmap = new mu.Pixmap(mu.ColorSpace.DeviceGray, [0, 0, width, HIGH], false);
  const device = new mu.DrawDevice(mu.Matrix.identity, pixmap);
  try {
    pixmap.clear(255);
    draw(device);
    device.close();
    const [all, stride] = [pixmap.getPixels(), pixmap.getStride()];
    return Array.from({ length: count }, (_, nth) => {
      const own = new Float32Array(WIDE * HIGH);
      for (let y = 0; y < HIGH; y++)
        for (let x = 0; x < WIDE; x++)
          own[y * WIDE + x] = (255 - (all[y * stride + nth * WIDE + x] ?? 255)) / 255;
      return own;
    });
  } finally {
    device.destroy();
    pixmap.destroy();
  }
}

function drawnInOwn(
  mu: typeof mupdf,
  { font }: OwnFont,
  glyphs: readonly number[],
  { size, stretch, by }: Fit,
): Float32Array[] {
  const text = new mu.Text();
  try {
    for (const [nth, glyph] of glyphs.entries())
      text.showGlyph(
        font,
        [SIZE * size * stretch, 0, 0, -SIZE * size, nth * WIDE + LEFT + by, FOOT],
        glyph,
        0,
        0,
      );
    return cells(mu, glyphs.length, (device) => {
      device.fillText(text, mu.Matrix.identity, mu.ColorSpace.DeviceGray, [0], 1);
    });
  } finally {
    text.destroy();
  }
}

/** With the font as it is in the file, on a page of its own: so every kind of font is drawn as its pages are. */
function drawnInFile(
  mu: typeof mupdf,
  { object, step }: PageFont,
  codes: readonly number[],
): Float32Array[] {
  const document = new mu.PDFDocument();
  try {
    const map = document.newGraftMap();
    const [resources, fonts] = [document.newDictionary(), document.newDictionary()];
    fonts.put('F', map.graftObject(object));
    resources.put('Font', fonts);
    const letters = codes.map((code, nth) => {
      const text = code.toString(16).padStart((step ?? 1) * 2, '0');
      return `1 0 0 1 ${String(nth * WIDE + LEFT)} ${String(HIGH - FOOT)} Tm <${text}> Tj`;
    });
    const content = `BT /F ${String(SIZE)} Tf ${letters.join(' ')} ET`;
    const size: mupdf.Rect = [0, 0, codes.length * WIDE, HIGH];
    document.insertPage(-1, document.addPage(size, 0, resources, content));
    const page = document.loadPage(0);
    try {
      return cells(mu, codes.length, (device) => {
        page.run(device, mu.Matrix.identity);
      });
    } finally {
      page.destroy();
    }
  } finally {
    document.destroy();
  }
}
