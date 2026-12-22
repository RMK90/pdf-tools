import type * as mupdf from 'mupdf';

type Box = readonly [x0: number, y0: number, x1: number, y1: number];
type Six = [number, number, number, number, number, number];

/** What part of the paper a page shows, and how it is turned. */
export interface PageFrame {
  /** In the coordinates of the page, which grow to the right and up. */
  readonly box: Box;
  /** Clockwise. */
  readonly rotation: 0 | 90 | 180 | 270;
}

export function pageFrame(page: mupdf.PDFObject): PageFrame {
  const paper = boxOf(page, 'MediaBox');
  const crop = boxOf(page, 'CropBox');
  const shown = crop === undefined || paper === undefined ? (crop ?? paper) : overlap(crop, paper);
  const rotate = page.getInheritable('Rotate');
  const turns = rotate.isNumber() ? Math.round(rotate.asNumber() / 90) : 0;
  return {
    // A page without a usable box is shown as A4.
    box: shown ?? paper ?? [0, 0, 595, 842],
    rotation: ((((turns % 4) + 4) % 4) * 90) as PageFrame['rotation'],
  };
}

/** Width and height as people see them. */
export function seenSize({ box: [x0, y0, x1, y1], rotation }: PageFrame): [number, number] {
  return rotation % 180 === 0 ? [x1 - x0, y1 - y0] : [y1 - y0, x1 - x0];
}

/** From a place as people see it, from the top left corner and down, to the page itself. */
export function seenToPage({ box: [x0, y0, x1, y1], rotation }: PageFrame): Six {
  switch (rotation) {
    case 0:
      return [1, 0, 0, -1, x0, y1];
    case 90:
      return [0, 1, 1, 0, x0, y0];
    case 180:
      return [-1, 0, 0, 1, x1, y0];
    case 270:
      return [0, -1, -1, 0, x1, y1];
  }
}

function boxOf(page: mupdf.PDFObject, name: 'MediaBox' | 'CropBox'): Box | undefined {
  const value = page.getInheritable(name);
  if (!value.isArray()) return undefined;
  const [a = 0, b = 0, c = 0, d = 0] = [0, 1, 2, 3].map((at) => {
    const side = value.get(at);
    return side.isNumber() ? side.asNumber() : 0;
  });
  return usable([Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]);
}

const overlap = (one: Box, other: Box) =>
  usable([
    Math.max(one[0], other[0]),
    Math.max(one[1], other[1]),
    Math.min(one[2], other[2]),
    Math.min(one[3], other[3]),
  ]);

const usable = (box: Box) => (box[2] > box[0] && box[3] > box[1] ? box : undefined);
