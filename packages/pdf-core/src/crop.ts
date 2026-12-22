import * as mupdf from 'mupdf';
import type { OnProgress } from './engine.ts';
import { pageFrame, seenToPage } from './page-frame.ts';

/** From the top left corner of a page as people see it, in points. */
export type SeenBox = readonly [x: number, y: number, width: number, height: number];

export interface PageCrop {
  /** Counted from 0. */
  readonly page: number;
  readonly box: SeenBox;
}

/** Pages smaller than this are of no use, and some readers refuse them. In points. */
const LEAST = 3;
/** Longest side of the picture that content is looked for in, in pixels. */
const LOOK = 900;
/** Lighter than this, of 255, is paper. Scans are rarely all white. */
const PAPER = 240;

/** Shows only a part of pages. What lies outside is hidden, and stays in the file. */
export function cropPages(document: mupdf.PDFDocument, crops: readonly PageCrop[]): void {
  for (const { page, box } of crops) {
    const object = document.findPage(page);
    const frame = pageFrame(object);
    const [x, y, width, height] = box;
    const place = (across: number, down: number) => {
      const [a, b, c, d, e, f] = seenToPage(frame);
      return [a * across + c * down + e, b * across + d * down + f] as const;
    };
    const [[ax, ay], [bx, by]] = [place(x, y), place(x + width, y + height)];
    // Never beyond what the page shows now, which may be cropped already.
    const shown = [
      Math.max(Math.min(ax, bx), frame.box[0]),
      Math.max(Math.min(ay, by), frame.box[1]),
      Math.min(Math.max(ax, bx), frame.box[2]),
      Math.min(Math.max(ay, by), frame.box[3]),
    ] as const;
    if (shown[2] - shown[0] < LEAST || shown[3] - shown[1] < LEAST) continue;
    object.put('CropBox', [...shown]);
  }
}

/** The smallest box around everything that is not paper, for each page. Undefined for empty ones. */
export function contentBoxes(
  document: mupdf.PDFDocument,
  pages: readonly number[],
  onProgress?: OnProgress,
): (SeenBox | undefined)[] {
  return pages.map((at, done) => {
    onProgress?.(done / pages.length);
    const page = document.loadPage(at);
    const [x0, y0, x1, y1] = page.getBounds();
    const scale = LOOK / Math.max(x1 - x0, y1 - y0, 1);
    const pixmap = page.toPixmap(
      mupdf.Matrix.scale(scale, scale),
      mupdf.ColorSpace.DeviceGray,
      false,
      true,
    );
    try {
      const found = darkBox(pixmap);
      if (found === undefined) return undefined;
      const [left, top, right, bottom] = found;
      // Whole pixels, so nothing at the edge is cut.
      return [left / scale, top / scale, (right - left) / scale, (bottom - top) / scale];
    } finally {
      pixmap.destroy();
      page.destroy();
    }
  });
}

function darkBox(pixmap: mupdf.Pixmap): [number, number, number, number] | undefined {
  const [width, height, stride] = [pixmap.getWidth(), pixmap.getHeight(), pixmap.getStride()];
  const pixels = pixmap.getPixels();
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((pixels[y * stride + x] ?? 255) >= PAPER) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  return right < 0 ? undefined : [left, top, right + 1, bottom + 1];
}
