import type * as mupdf from 'mupdf';
import type { Box } from '@pdf-tools/reading';
import { lent } from '../shade.ts';

/** A picture where the page shows it, which can be less than the whole of it. */
export interface SeenPicture {
  /** Of the whole picture. */
  readonly box: Box;
  readonly seen: Box;
  /** Cut off by something else than an upright box, drawn through a mask, or seen through. */
  readonly isCutOut: boolean;
  /** Colours that run into each other, which the engine hands over as a picture. */
  readonly isShade?: true;
  /** Part of a mask: it says how much of something else is seen, and nobody sees it itself. */
  readonly isMask?: true;
  /** Which one it is of those that are no mask, from 0. */
  readonly nth: number;
}
/** Things that a list of boxes does not say, and that change what a page looks like. */
export interface AsDrawn {
  /** In the order in which they are drawn. */
  readonly pictures: readonly SeenPicture[];
  /** A line so thick that it is a shade: its box in the list is twice as high as the line. */
  readonly thick: readonly { readonly box: Box; readonly line: Box }[];
  /** Lines of dots or dashes, which the list gives as if they were whole. */
  readonly broken: readonly { readonly box: Box; readonly style: 'dashed' | 'dotted' }[];
  /** Lines that nobody sees, since a shade was drawn over all of them later: their boxes in the list. */
  readonly covered: readonly Box[];
}

/** In points. */
const THICK = 3;
/** A shade over a line that is this wide and high at least, and so many lines at most are looked at. */
const COVER = 40;
const LINES = 5000;

/** The list gives a shade as far as it is cut, also where that is beyond the page. */
const EVERYWHERE: Box = [-1e9, -1e9, 1e9, 1e9];

export const both = (one: Box, other: Box): Box => [
  Math.max(one[0], other[0]),
  Math.max(one[1], other[1]),
  Math.min(one[2], other[2]),
  Math.min(one[3], other[3]),
];

/** Goes over the page once more, only to look. It draws nothing. */
export function asDrawn(mu: typeof mupdf, page: mupdf.PDFPage): AsDrawn {
  const pictures: SeenPicture[] = [];
  const thick: { box: Box; line: Box }[] = [];
  const broken: { box: Box; style: 'dashed' | 'dotted' }[] = [];
  const covered: Box[] = [];
  let lines: Box[] = [];
  /** Inside something that is seen through, or that mixes its colours with those below. */
  let inGroup = 0;
  const groups: boolean[] = [];
  /** Inside something of which only a part is seen, as a pale photo behind a text. */
  let faint = 0;
  const alphas: number[] = [];
  const clips: { readonly box: Box; readonly isOdd: boolean }[] = [
    { box: EVERYWHERE, isOdd: false },
  ];
  const last = () => clips.at(-1) ?? { box: EVERYWHERE, isOdd: false };
  const clip = (box: Box, isOdd: boolean) => {
    const before = last();
    clips.push({ box: both(before.box, box), isOdd: isOdd || before.isOdd });
  };
  let inMask = 0;
  let count = 0;
  const counted = () => (inMask > 0 ? { isMask: true as const, nth: -1 } : { nth: count++ });
  const picture = (ctm: mupdf.Matrix) => {
    const box = mu.Rect.transform([0, 0, 1, 1], ctm);
    const { box: cut, isOdd } = last();
    const isCutOut = isOdd || faint > 0;
    const seen = both(both(box, cut), page.getBounds());
    pictures.push({ box, seen, isCutOut, ...counted() });
  };
  const device = new mu.Device({
    clipPath(path, _, ctm) {
      clip(boundsOf(path, ctm), !isUprightBox(path, ctm));
      path.destroy();
    },
    clipStrokePath(path, stroke, ctm) {
      clip(path.getBounds(stroke, ctm), true);
      path.destroy();
      stroke.destroy();
    },
    clipText(text) {
      clip(last().box, true);
      text.destroy();
    },
    clipStrokeText(text, stroke) {
      clip(last().box, true);
      text.destroy();
      stroke.destroy();
    },
    clipImageMask(image, ctm) {
      clip(mu.Rect.transform([0, 0, 1, 1], ctm), true);
      image.destroy();
    },
    beginMask(_, __, space) {
      inMask++;
      space.destroy();
    },
    endMask() {
      inMask--;
      clip(last().box, true);
    },
    popClip() {
      if (clips.length > 1) clips.pop();
    },
    fillImage(image, ctm) {
      picture(ctm);
      image.destroy();
    },
    fillImageMask(image, ctm, space) {
      picture(ctm);
      image.destroy();
      space.destroy();
    },
    fillShade(shade, ctm) {
      const own = lent(shade);
      const { box: cut, isOdd } = last();
      const box = both(mu.Rect.transform(own.getBounds(), ctm), cut);
      const seen = both(box, page.getBounds());
      pictures.push({ box, seen, isCutOut: isOdd || faint > 0, isShade: true, ...counted() });
    },
    beginGroup(_, space, __, ___, blend, alpha) {
      groups.push(alpha < 1 || blend !== 'Normal');
      if (groups.at(-1) === true) inGroup++;
      alphas.push(alpha);
      if (alpha < 1) faint++;
      space.destroy();
    },
    endGroup() {
      if (groups.pop() === true) inGroup--;
      if ((alphas.pop() ?? 1) < 1) faint--;
    },
    fillPath(path, _, ctm, space, __, alpha) {
      const { box: cut, isOdd } = last();
      const [left, top, right, bottom] = both(boundsOf(path, ctm), cut);
      const isLarge = right - left > COVER && bottom - top > COVER;
      const isPlain = alpha === 1 && inMask === 0 && inGroup === 0 && !isOdd;
      if (isLarge && isPlain && isUprightBox(path, ctm)) {
        const isUnder = ([x, y, to, below]: Box) =>
          x > left && y > top && to < right && below < bottom;
        covered.push(...lines.filter(isUnder));
        lines = lines.filter((line) => !isUnder(line));
      }
      path.destroy();
      space.destroy();
    },
    strokePath(path, stroke, ctm, space) {
      const [a, b, c, d] = ctm;
      const width = stroke.getLineWidth() * Math.sqrt(Math.abs(a * d - b * c));
      const [x, y, to, below] = path.getBounds(stroke, ctm);
      const half = width / 2;
      // The list says it wider than it is, by half on each side.
      const box: Box = [x - half, y - half, to + half, below + half];
      if (inMask === 0 && lines.length < LINES) lines.push(box);
      const [on] = stroke.getDashes() ?? [];
      if (on !== undefined && broken.length < LINES)
        broken.push({ box, style: on <= stroke.getLineWidth() * 1.5 ? 'dotted' : 'dashed' });
      // Its first and its last dot, drawn once more, are no line from one to the other.
      if (on === undefined && isOnlyDots(path)) covered.push(box);
      if (width > THICK && isOneLine(path)) {
        const [left, top, right, bottom] = boundsOf(path, ctm);
        const over = stroke.getLineCap() === 0 ? 0 : half;
        const line: Box =
          right - left > bottom - top
            ? [left - over, top - half, right + over, bottom + half]
            : [left - half, top - over, right + half, bottom + over];
        thick.push({ box, line });
      }
      path.destroy();
      stroke.destroy();
      space.destroy();
    },
  });
  try {
    page.runPageContents(device, mu.Matrix.identity);
    device.close();
  } finally {
    device.destroy();
  }
  return { pictures, thick, broken, covered };
}

/** Of a path that is filled: the binding takes null there, and its type does not say so. */
export const boundsOf = (path: mupdf.Path, ctm: mupdf.Matrix): Box =>
  path.getBounds(null as unknown as mupdf.StrokeState, ctm);

const NEAR = 0.05;

/** Four corners at most, each straight above the last one or beside it. */
function isUprightBox(path: mupdf.Path, [a, b, c, d]: mupdf.Matrix): boolean {
  let [corners, others] = [0, 0];
  let last: readonly [number, number] = [0, 0];
  const at = (x: number, y: number) => [a * x + c * y, b * x + d * y] as const;
  path.walk({
    moveTo(x, y) {
      last = at(x, y);
      corners++;
    },
    lineTo(x, y) {
      const next = at(x, y);
      if (Math.abs(next[0] - last[0]) > NEAR && Math.abs(next[1] - last[1]) > NEAR) others++;
      last = next;
      corners++;
    },
    curveTo() {
      others++;
    },
  });
  return others === 0 && corners <= 6;
}

/** Two lines or more, each of which ends where it starts. */
function isOnlyDots(path: mupdf.Path): boolean {
  let [starts, others] = [0, 0];
  let last: readonly [number, number] = [0, 0];
  path.walk({
    moveTo(x, y) {
      last = [x, y];
      starts++;
    },
    lineTo(x, y) {
      if (Math.abs(x - last[0]) > NEAR || Math.abs(y - last[1]) > NEAR) others++;
    },
    curveTo() {
      others++;
    },
  });
  return starts > 1 && others === 0;
}

function isOneLine(path: mupdf.Path): boolean {
  let [starts, lines, others] = [0, 0, 0];
  path.walk({
    moveTo() {
      starts++;
    },
    lineTo() {
      lines++;
    },
    curveTo() {
      others++;
    },
    closePath() {
      others++;
    },
  });
  return starts === 1 && lines === 1 && others === 0;
}
