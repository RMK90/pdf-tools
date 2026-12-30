import type * as mupdf from 'mupdf';
import type { Box, LayoutReader, PlacedDrawing } from '@pdf-tools/reading';
import { lent } from '../shade.ts';
import { both, boundsOf } from './as-drawn.ts';
import type { PictureStore } from './pictures.ts';

/** Dots for each point of the page. Printed, lines and small shapes are still even with so many. */
const FINE = 3;
/** In dots, the longer side of a drawing. */
const LARGEST = 2400;
/** Around it, for the edge of what is drawn. */
const ROOM = 0;
/** In points: what reaches this much further out on every side is the ground of a drawing, and no part of it. */
const GROUND = 3;

type Kept = Pick<PictureStore, 'keep' | 'keepPhoto'>;
type Drawing = ReturnType<LayoutReader['drawingsOn']>['drawings'][number];

/**
 * Pictures of what a page draws and Word cannot, without any letter and without the pictures of the page: those
 * come by themselves. The same drawing is made once, wherever it stands.
 */
export class DrawingStore {
  readonly #mu: typeof mupdf;
  readonly #pictures: Kept;
  /** By everything that was drawn, so that nothing is drawn again to find out that it is known. */
  readonly #known = new Map<string, number | undefined>();

  constructor(mu: typeof mupdf, pictures: Kept) {
    this.#mu = mu;
    this.#pictures = pictures;
  }

  add(
    page: mupdf.PDFPage,
    drawings: readonly Drawing[],
    [x, y]: readonly [number, number],
    /** Lines that Word draws itself. They are left out, or they would be there twice. */
    lines: readonly Box[] = [],
  ): PlacedDrawing[] {
    if (drawings.length === 0) return [];
    const mu = this.#mu;
    const wanted = drawings.map(({ box, isOnShade, picturesBefore }) => ({
      ...{ isOnShade, picturesBefore },
      box: [box[0] - ROOM, box[1] - ROOM, box[2] + ROOM, box[3] + ROOM] as const,
      sum: new Sum(),
    }));
    const list = new mu.DisplayList(page.getBounds());
    try {
      const target = new mu.DisplayListDevice(list);
      const filter = onlyDrawn(
        mu,
        target,
        wanted.map(({ box, sum }) => ({
          box: [box[0] + x, box[1] + y, box[2] + x, box[3] + y],
          sum,
        })),
        new Set(lines.map(keyOf)),
      );
      try {
        page.runPageContents(filter, mu.Matrix.identity);
        filter.close();
        target.close();
      } finally {
        filter.destroy();
        target.destroy();
      }
      return wanted.flatMap(({ box, isOnShade, picturesBefore, sum }): PlacedDrawing[] => {
        const key = `${sum.toString()} ${sizeOf(box).join(' ')}`;
        if (!this.#known.has(key)) this.#known.set(key, this.#draw(list, box, [x, y]));
        const picture = this.#known.get(key);
        return picture === undefined
          ? []
          : [{ picture, box, stands: isOnShade ? 'over' : 'behind', picturesBefore }];
      });
    } finally {
      list.destroy();
    }
  }

  /** A picture that a page cuts to some shape: number "at" of those that are drawn on it. */
  cutOut(page: mupdf.PDFPage, at: number, box: Box, isOver = false): number | undefined {
    const mu = this.#mu;
    const [width, height] = sizeOf(box);
    const draw = (hasHoles: boolean) => {
      const pixmap = new mu.Pixmap(mu.ColorSpace.DeviceRGB, [0, 0, width, height], hasHoles);
      if (hasHoles) pixmap.clear();
      else pixmap.clear(255);
      const [across, down] = [width / (box[2] - box[0]), height / (box[3] - box[1])];
      const device = new mu.DrawDevice(
        [across, 0, 0, down, -box[0] * across, -box[1] * down],
        pixmap,
      );
      const filter = onlyPicture(mu, device, at);
      try {
        page.runPageContents(filter, mu.Matrix.identity);
        filter.close();
        device.close();
      } finally {
        filter.destroy();
        device.destroy();
      }
      return pixmap;
    };
    return this.#pictures.keepPhoto(draw, isOver);
  }

  #draw(list: mupdf.DisplayList, box: Box, [x, y]: readonly [number, number]): number | undefined {
    const mu = this.#mu;
    const [width, height] = sizeOf(box);
    const pixmap = new mu.Pixmap(mu.ColorSpace.DeviceRGB, [0, 0, width, height], true);
    try {
      pixmap.clear();
      const [across, down] = [width / (box[2] - box[0]), height / (box[3] - box[1])];
      const device = new mu.DrawDevice(
        [across, 0, 0, down, -(box[0] + x) * across, -(box[1] + y) * down],
        pixmap,
      );
      try {
        list.run(device, mu.Matrix.identity);
        device.close();
      } finally {
        device.destroy();
      }
      return this.#pictures.keep(pixmap);
    } finally {
      pixmap.destroy();
    }
  }
}

function sizeOf([left, top, right, bottom]: Box): [width: number, height: number] {
  const [wide, high] = [right - left, bottom - top];
  const scale = Math.min(FINE, LARGEST / Math.max(wide, high));
  return [Math.max(1, Math.round(wide * scale)), Math.max(1, Math.round(high * scale))];
}

/** The sides of what the engine names twice are the same numbers. */
const keyOf = (box: Box): string => box.map((side) => side.toFixed(1)).join(' ');

/** Passes on what is drawn in one of the places, but for letters and pictures. */
function onlyDrawn(
  mu: typeof mupdf,
  to: mupdf.Device,
  places: readonly { readonly box: Box; readonly sum: Sum }[],
  lines: ReadonlySet<string>,
): mupdf.Device {
  /** What cuts the drawing off here: part of how it looks. */
  const clips: number[] = [];
  /** Where something can be seen inside them. */
  const open: Box[] = [EVERYWHERE];
  let inMask = 0;
  const say = (box: Box, values: (own: Box) => Iterable<number>, isPainted: boolean) => {
    if (lines.has(keyOf(box))) return false;
    const near = places.filter(
      (one) =>
        box[0] < one.box[2] && box[2] > one.box[0] && box[1] < one.box[3] && box[3] > one.box[1],
    );
    const own = isPainted
      ? near.filter(
          (one) =>
            box[0] > one.box[0] - GROUND ||
            box[1] > one.box[1] - GROUND ||
            box[2] < one.box[2] + GROUND ||
            box[3] < one.box[3] + GROUND,
        )
      : near;
    for (const { box: place, sum } of own) for (const value of values(place)) sum.add(value);
    return own.length > 0;
  };
  const pathIn = (path: mupdf.Path, [a, b, c, d, e, f]: mupdf.Matrix, [left, top]: Box) => {
    const out: number[] = [];
    // In tenths of a dot, from the corner of the drawing.
    const at = (px: number, py: number) => {
      out.push(
        Math.round((a * px + c * py + e - left) * 30),
        Math.round((b * px + d * py + f - top) * 30),
      );
    };
    path.walk({
      moveTo(px, py) {
        out.push(1);
        at(px, py);
      },
      lineTo(px, py) {
        out.push(2);
        at(px, py);
      },
      curveTo(x1, y1, x2, y2, x3, y3) {
        out.push(3);
        at(x1, y1);
        at(x2, y2);
        at(x3, y3);
      },
      closePath() {
        out.push(4);
      },
    });
    return out;
  };
  const inks = (colour: readonly number[], alpha: number) =>
    [...colour, alpha].map((part) => Math.round(part * 1000));
  const widthOf = (stroke: mupdf.StrokeState, [a, b, c, d]: mupdf.Matrix) =>
    Math.round(stroke.getLineWidth() * Math.sqrt(Math.abs(a * d - b * c)) * 100);
  const clip = (value: number, box: Box = EVERYWHERE) => {
    clips.push(value);
    open.push(both(open.at(-1) ?? EVERYWHERE, box));
  };
  const nothing = () => {
    const path = new mu.Path();
    to.clipPath(path, false, mu.Matrix.identity);
    path.destroy();
    clip(0);
  };
  /** The binding gives an object of its own for each. A map has thousands. */
  const drop = (...own: readonly { destroy(): void }[]) => {
    for (const one of own) one.destroy();
  };
  return new mu.Device({
    fillPath(path, evenOdd, ctm, space, colour, alpha) {
      const values = (box: Box) => [
        5,
        ...clips,
        ...inks(colour, alpha),
        Number(evenOdd),
        ...pathIn(path, ctm, box),
      ];
      if (say(boundsOf(path, ctm), values, inMask === 0) || inMask > 0)
        to.fillPath(path, evenOdd, ctm, space, colour as mupdf.Color, alpha);
      drop(path, space);
    },
    strokePath(path, stroke, ctm, space, colour, alpha) {
      const values = (box: Box) => [
        6,
        ...clips,
        ...inks(colour, alpha),
        widthOf(stroke, ctm),
        ...pathIn(path, ctm, box),
      ];
      if (say(path.getBounds(stroke, ctm), values, false) || inMask > 0)
        to.strokePath(path, stroke, ctm, space, colour as mupdf.Color, alpha);
      drop(path, stroke, space);
    },
    clipPath(path, evenOdd, ctm) {
      to.clipPath(path, evenOdd, ctm);
      const box = boundsOf(path, ctm);
      clip(Math.round((box[2] - box[0]) * 30) * 31 + Math.round((box[3] - box[1]) * 30), box);
      drop(path);
    },
    clipStrokePath(path, stroke, ctm) {
      to.clipStrokePath(path, stroke, ctm);
      clip(widthOf(stroke, ctm));
      drop(path, stroke);
    },
    // A text that something is painted through is a text all the same.
    clipText(text) {
      nothing();
      drop(text);
    },
    clipStrokeText(text, stroke) {
      nothing();
      drop(text, stroke);
    },
    fillText(text, _, space) {
      drop(text, space);
    },
    strokeText(text, stroke, _, space) {
      drop(text, stroke, space);
    },
    ignoreText(text) {
      drop(text);
    },
    clipImageMask(image, ctm) {
      to.clipImageMask(image, ctm);
      clip(image.getWidth() * 31 + image.getHeight());
      drop(image);
    },
    popClip() {
      to.popClip();
      clips.pop();
      if (open.length > 1) open.pop();
    },
    fillShade(shade, ctm, alpha) {
      const own = lent(shade);
      const box = both(open.at(-1) ?? EVERYWHERE, mu.Rect.transform(own.getBounds(), ctm));
      // Nothing says which colours it has, so no two are the same.
      if (say(box, () => [++shades], false) || inMask > 0) to.fillShade(own, ctm, alpha);
    },
    fillImage(image, ctm, alpha) {
      if (inMask > 0) to.fillImage(image, ctm, alpha);
      drop(image);
    },
    fillImageMask(image, ctm, space, colour, alpha) {
      if (inMask > 0) to.fillImageMask(image, ctm, space, colour as mupdf.Color, alpha);
      drop(image, space);
    },
    beginMask(area, luminosity, space, colour) {
      inMask++;
      to.beginMask(area, luminosity, space, colour as mupdf.Color);
      drop(space);
    },
    endMask() {
      inMask--;
      to.endMask();
      clip(1);
    },
    beginGroup(area, space, isolated, knockout, blendmode, alpha) {
      to.beginGroup(area, space, isolated, knockout, blendmode, alpha);
      drop(space);
    },
    endGroup() {
      to.endGroup();
    },
    beginTile(area, view, across, down, ctm, id, document) {
      return to.beginTile(area, view, across, down, ctm, id, document);
    },
    endTile() {
      to.endTile();
    },
  });
}

const EVERYWHERE: Box = [-Infinity, -Infinity, Infinity, Infinity];
let shades = 0;

/** Two sums of 32 bits of everything that a drawing is made of. */
class Sum {
  #one = 0x811c9dc5;
  #other = 5381;
  add(value: number): void {
    this.#one = Math.imul(this.#one ^ Math.round(value), 0x01000193);
    this.#other = (Math.imul(this.#other, 33) + Math.round(value)) | 0;
  }
  toString = (): string => `${String(this.#one)} ${String(this.#other)}`;
}

/** Passes on one picture alone, with everything that cuts it. */
function onlyPicture(mu: typeof mupdf, to: mupdf.Device, wanted: number): mupdf.Device {
  let [inMask, count] = [0, 0];
  const isWanted = () => inMask > 0 || count++ === wanted;
  return new mu.Device({
    clipPath(path, evenOdd, ctm) {
      to.clipPath(path, evenOdd, ctm);
      path.destroy();
    },
    clipStrokePath(path, stroke, ctm) {
      to.clipStrokePath(path, stroke, ctm);
      path.destroy();
      stroke.destroy();
    },
    clipText(text, ctm) {
      to.clipText(text, ctm);
      text.destroy();
    },
    clipStrokeText(text, stroke, ctm) {
      to.clipStrokeText(text, stroke, ctm);
      text.destroy();
      stroke.destroy();
    },
    clipImageMask(image, ctm) {
      to.clipImageMask(image, ctm);
      image.destroy();
    },
    popClip() {
      to.popClip();
    },
    beginMask(area, luminosity, space, colour) {
      inMask++;
      to.beginMask(area, luminosity, space, colour as mupdf.Color);
      space.destroy();
    },
    endMask() {
      inMask--;
      to.endMask();
    },
    // How its colours mix with those below cannot be said in Word, but how much is seen of it can.
    beginGroup(area, space, isolated, knockout, _, alpha) {
      to.beginGroup(area, space, isolated, knockout, 'Normal', alpha);
      space.destroy();
    },
    endGroup() {
      to.endGroup();
    },
    fillPath(path, evenOdd, ctm, space, colour, alpha) {
      if (inMask > 0) to.fillPath(path, evenOdd, ctm, space, colour as mupdf.Color, alpha);
      path.destroy();
      space.destroy();
    },
    fillShade(shade, ctm, alpha) {
      // It is counted as a picture, as in "asDrawn".
      const own = lent(shade);
      if (isWanted()) to.fillShade(own, ctm, alpha);
    },
    fillImage(image, ctm, alpha) {
      if (isWanted()) to.fillImage(image, ctm, alpha);
      image.destroy();
    },
    fillImageMask(image, ctm, space, colour, alpha) {
      if (isWanted()) to.fillImageMask(image, ctm, space, colour as mupdf.Color, alpha);
      image.destroy();
      space.destroy();
    },
  });
}
