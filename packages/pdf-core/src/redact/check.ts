import type * as mupdf from 'mupdf';
import type { RedactColour } from '../engine.ts';
import { areaIn, type Area, type Six } from './shapes.ts';
import { HOLDERS, insideOf, pagesOf, TELLING } from './hidden.ts';
import { entriesOf, itemsOf } from './walk.ts';

/** What was cut on a page, in points from the top left corner of the page as it is seen. */
export interface CutPage {
  readonly page: number;
  /** What people marked. */
  readonly marks: readonly mupdf.Rect[];
  /** What is painted: the marks, and the whole letters that they cut. */
  readonly boxes: readonly mupdf.Rect[];
  /** Pictures that were made JPEG again, which are not quite even inside. */
  readonly jpegs: number;
}

/** How far a letter or a line may reach into a mark, in points. Rounding, not reading. */
const ROUNDING = 0.05;
/** Points of a shape that limits what is seen. More of them inside a mark can be letters. */
const MOST_POINTS = 30;
/**
 * JPEG makes ripples beside a hard edge. They reach as far as its blocks, in pixels, and come from
 * what is outside of the mark: the picture was searched before it was made a JPEG.
 */
const JPEG_REACH = 17;
/** What an even part of a JPEG may differ beyond that. */
const JPEG_NOISE = 12;

/**
 * Looks for anything that is left under the boxes and for keys that can repeat it, in a file that was
 * saved and opened again. It reads what the engine would draw, piece by piece, so it finds what the
 * box hides. The document is changed on the way: all layers are switched on.
 */
export function isClean(
  mu: typeof mupdf,
  document: mupdf.PDFDocument,
  cuts: readonly CutPage[],
  colour: RedactColour,
): boolean {
  if (document.countVersions() > 1 || !hasNoTellingKeys(document)) return false;
  return cuts.every((cut) => {
    const page = document.loadPage(cut.page);
    try {
      return (
        !hasNoteIn(page, cut.marks) &&
        !hasLetterIn(page, cut.marks) &&
        !hasDrawingIn(mu, document, page, cut) &&
        isEven(mu, page, cut.boxes, colour)
      );
    } finally {
      page.destroy();
    }
  });
}

const overlaps = (one: Area, other: Area, by = ROUNDING) =>
  Math.min(one[2], other[2]) - Math.max(one[0], other[0]) > by &&
  Math.min(one[3], other[3]) - Math.max(one[1], other[1]) > by;

function hasNoTellingKeys(document: mupdf.PDFDocument): boolean {
  const trailer = document.getTrailer();
  if (!trailer.get('Info').isNull()) return false;
  const root = trailer.get('Root');
  const banned = ['Outlines', 'StructTreeRoot', 'Names', 'Dests', 'OpenAction', 'PageLabels'];
  if (banned.some((key) => !root.get(key).isNull())) return false;
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    if (!object.isDictionary()) continue;
    if (tells(object)) return false;
    if (object.get('Type').toString() === '/EmbeddedFile') return false;
  }
  return pagesOf(document).every((page) =>
    itemsOf(page.get('Annots')).every((note) => !HOLDERS.has(note.get('Subtype').toString())),
  );
}

const tells = (list: mupdf.PDFObject): boolean =>
  TELLING.some((key) => !list.get(key).isNull()) || insideOf(list).some(tells);

const hasNoteIn = (page: mupdf.PDFPage, marks: readonly mupdf.Rect[]) =>
  [...page.getAnnotations(), ...page.getWidgets(), ...page.getLinks()].some((note) =>
    marks.some((mark) => overlaps(note.getBounds(), mark)),
  );

/** Whitespace has no ink, and says nothing but that there were several words. */
function hasLetterIn(page: mupdf.PDFPage, marks: readonly mupdf.Rect[]): boolean {
  return letterBoxes(page).some(
    ({ text, box }) => text.trim() !== '' && marks.some((mark) => overlaps(box, mark)),
  );
}

export function letterBoxes(page: mupdf.PDFPage): { readonly text: string; readonly box: Area }[] {
  const letters: { text: string; box: Area }[] = [];
  const text = page.toStructuredText('preserve-whitespace,ignore-actualtext,clip=no');
  try {
    text.walk({
      onChar(letter, _origin, _font, _size, quad) {
        const xs = [quad[0], quad[2], quad[4], quad[6]];
        const ys = [quad[1], quad[3], quad[5], quad[7]];
        const box: Area = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
        letters.push({ text: letter, box });
      },
    });
  } finally {
    text.destroy();
  }
  return letters;
}

/** Follows everything that the page draws, whether it can be seen or not. */
export function hasDrawingIn(
  mu: typeof mupdf,
  document: mupdf.PDFDocument,
  page: mupdf.PDFPage,
  { marks, boxes, jpegs }: CutPage,
): boolean {
  const found = { left: 0, painted: 0, uneven: 0, shades: 0 };
  const left = () => {
    found.left++;
  };
  const isMarked = (area: Area) => marks.some((mark) => overlaps(area, mark));
  const onPath = (path: mupdf.Path, matrix: mupdf.Matrix, lineWidth = 0) => {
    const { area } = pointsOf(path, matrix);
    const half = (lineWidth * Math.hypot(matrix[0], matrix[1])) / 2;
    const wide: Area = [area[0] - half, area[1] - half, area[2] + half, area[3] + half];
    if (!isMarked(wide)) return;
    // Our own boxes, each once.
    if (lineWidth === 0 && boxes.some((box) => isAt(box, area))) found.painted++;
    else left();
  };
  const onLimit = (path: mupdf.Path, matrix: mupdf.Matrix) => {
    const { points } = pointsOf(path, matrix);
    for (const mark of marks)
      if (
        points.filter(([x, y]) => overlaps([x - 1, y - 1, x + 1, y + 1], mark)).length > MOST_POINTS
      )
        left();
  };
  const onImage = (image: mupdf.Image, matrix: mupdf.Matrix) => {
    const area = areaIn([0, 0, 1, 1], matrix);
    if (!isMarked(area)) return;
    const mask = image.getMask();
    for (const part of mask === null ? [image] : [image, mask])
      for (const mark of marks) {
        if (!overlaps(area, mark)) continue;
        if (spreadOf(part, matrix, mark, 1) === 0) continue;
        found.uneven++;
        if (spreadOf(part, matrix, mark, JPEG_REACH) > JPEG_NOISE) left();
      }
  };
  const device = new mu.Device({
    fillPath: (path, _rule, matrix) => {
      onPath(path, matrix);
    },
    strokePath: (path, stroke, matrix) => {
      onPath(path, matrix, Math.max(stroke.getLineWidth(), 0.01));
    },
    clipPath: (path, _rule, matrix) => {
      onLimit(path, matrix);
    },
    clipStrokePath: (path, _stroke, matrix) => {
      onLimit(path, matrix);
    },
    fillShade: (shade, matrix) => {
      if (isMarked(areaIn(shade.getBounds(), matrix))) found.shades++;
    },
    fillImage: onImage,
    fillImageMask: onImage,
    clipImageMask: onImage,
  });
  try {
    page.run(device, mu.Matrix.identity);
    device.close();
  } finally {
    device.destroy();
  }
  if (found.left > 0 || found.painted > boxes.length) return true;
  if (found.uneven > jpegs * marks.length) return true;
  // A gradient tells nothing. One made of triangles can be a picture.
  return found.shades > 0 && hasMesh(document);
}

const isAt = (one: Area, other: Area) =>
  one.every((side, at) => Math.abs(side - (other[at] ?? 0)) < 0.1);

function pointsOf(path: mupdf.Path, matrix: mupdf.Matrix) {
  const points: (readonly [number, number])[] = [];
  const [a, b, c, d, e, f] = matrix;
  const add = (x: number, y: number) => points.push([a * x + c * y + e, b * x + d * y + f]);
  path.walk({
    moveTo: add,
    lineTo: add,
    curveTo(x1, y1, x2, y2, x3, y3) {
      add(x1, y1);
      add(x2, y2);
      add(x3, y3);
    },
  });
  let area: Area = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points)
    area = [Math.min(area[0], x), Math.min(area[1], y), Math.max(area[2], x), Math.max(area[3], y)];
  return { points, area };
}

/**
 * How much the pixels of a picture differ under a mark. A picture that cannot be read counts as
 * different. Pixels at the edge are left out: the mark goes through the middle of the outermost ones.
 */
function spreadOf(image: mupdf.Image, matrix: mupdf.Matrix, mark: Area, edge: number): number {
  const [a, b, c, d, e, f] = matrix;
  const size = a * d - b * c;
  if (Math.abs(size) < 1e-9) return 0;
  const back: Six = [
    d / size,
    -b / size,
    -c / size,
    a / size,
    (c * f - d * e) / size,
    (b * e - a * f) / size,
  ];
  let pixmap: mupdf.Pixmap;
  try {
    pixmap = image.toPixmap();
  } catch {
    return 255;
  }
  try {
    const [width, height] = [pixmap.getWidth(), pixmap.getHeight()];
    const isUpright = (b === 0 && c === 0) || (a === 0 && d === 0);
    const [x0, y0, x1, y1] = areaIn(mark, back);
    const from = [
      Math.ceil(Math.max(0, x0) * width) + edge,
      Math.ceil(Math.max(0, y0) * height) + edge,
    ];
    const to = [
      Math.floor(Math.min(1, x1) * width) - edge,
      Math.floor(Math.min(1, y1) * height) - edge,
    ];
    const [count, stride] = [pixmap.getNumberOfComponents(), pixmap.getStride()];
    const pixels = pixmap.getPixels();
    const [least, most] = [new Uint8Array(count).fill(255), new Uint8Array(count)];
    for (let y = from[1] ?? 0; y < (to[1] ?? 0); y++)
      for (let x = from[0] ?? 0; x < (to[0] ?? 0); x++) {
        if (!isUpright) {
          // Of a turned picture only what is really inside.
          const [u, v] = [(x + 0.5) / width, (y + 0.5) / height];
          const at = [a * u + c * v + e, b * u + d * v + f] as const;
          const room = edge * (Math.hypot(a, b) / width + Math.hypot(c, d) / height);
          if (at[0] < mark[0] + room || at[0] > mark[2] - room) continue;
          if (at[1] < mark[1] + room || at[1] > mark[3] - room) continue;
        }
        for (let part = 0; part < count; part++) {
          const value = pixels[y * stride + x * count + part] ?? 0;
          if (value < (least[part] ?? 0)) least[part] = value;
          if (value > (most[part] ?? 0)) most[part] = value;
        }
      }
    let spread = 0;
    for (let part = 0; part < count; part++)
      spread = Math.max(spread, (most[part] ?? 0) - (least[part] ?? 0));
    return spread;
  } finally {
    pixmap.destroy();
  }
}

function hasMesh(document: mupdf.PDFDocument): boolean {
  for (let at = 1; at < document.countObjects(); at++) {
    const object = document.newIndirect(at);
    const kind = object.isDictionary() ? object.get('ShadingType') : undefined;
    if (kind?.isNumber() === true && kind.asNumber() >= 4) return true;
    // One that is written inside a list has no number of its own.
    if (object.isDictionary())
      for (const [, shading] of entriesOf(object.get('Shading')))
        if (shading.isDictionary() && shading.get('ShadingType').asNumber() >= 4) return true;
  }
  return false;
}

/** Whether the page shows the colour of the boxes in them, and nothing else. */
function isEven(
  mu: typeof mupdf,
  page: mupdf.PDFPage,
  boxes: readonly mupdf.Rect[],
  colour: RedactColour,
): boolean {
  const scale = 2;
  const wanted = colour === 'black' ? 0 : 255;
  const pixmap = page.toPixmap(mu.Matrix.scale(scale, scale), mu.ColorSpace.DeviceRGB, false);
  try {
    const [left, top, stride] = [pixmap.getX(), pixmap.getY(), pixmap.getStride()];
    const [width, height, pixels] = [pixmap.getWidth(), pixmap.getHeight(), pixmap.getPixels()];
    for (const [x0, y0, x1, y1] of boxes)
      for (
        let y = Math.max(0, Math.ceil(y0 * scale) + 1 - top);
        y < Math.min(height, Math.floor(y1 * scale) - 1 - top);
        y++
      )
        for (
          let x = Math.max(0, Math.ceil(x0 * scale) + 1 - left);
          x < Math.min(width, Math.floor(x1 * scale) - 1 - left);
          x++
        )
          for (let part = 0; part < 3; part++)
            if (pixels[y * stride + x * 3 + part] !== wanted) return false;
    return true;
  } finally {
    pixmap.destroy();
  }
}
