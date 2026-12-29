import type * as mupdf from 'mupdf';
import type { OnProgress } from '../engine.ts';
import { areaIn } from '../redact/shapes.ts';
import type { TextState } from './report.ts';

/** Pictures cover at least this share of a scan. The scans among the public files have 0.69 or more. */
const SCANNED = 0.5;
/** So many signs, or more, are text of the page, and no number or stamp on a scan. */
const TEXT = 100;
/** So many unseen signs, or more, are a layer of an earlier recognition. */
const LAYER = 5;

interface OwnText {
  readonly state: TextState;
  /** The middle of every sign, in points from the top left corner of the page as it shows. */
  readonly places: readonly (readonly [x: number, y: number])[];
}

export function textOnPages(
  mu: typeof mupdf,
  document: mupdf.PDFDocument,
  onProgress?: OnProgress,
): TextState[] {
  const count = document.countPages();
  return Array.from({ length: count }, (_, at) => {
    const page = document.loadPage(at);
    try {
      return ownText(mu, page).state;
    } finally {
      page.destroy();
      onProgress?.((at + 1) / count);
    }
  });
}

/**
 * What the page writes itself, seen or not, whether the file says which letters it is or not. Comments and
 * fields lie on the page and are no part of it.
 */
export function ownText(mu: typeof mupdf, page: mupdf.PDFPage): OwnText {
  const [left, top, right, bottom] = page.getBounds();
  const places: [number, number][] = [];
  let [unseen, covered] = [0, 0];
  const onText = (text: mupdf.Text, matrix: mupdf.Matrix) => {
    let found = 0;
    text.walk({
      showGlyph(font, own, glyph, unicode) {
        // One more letter of the sign before, or a space.
        if (glyph < 0 || (unicode > 0 && /^\s$/u.test(String.fromCodePoint(unicode)))) return;
        const [a, b, c, d, e, f] = mu.Matrix.concat(own, matrix);
        const [along, up] = [font.advanceGlyph(glyph) / 2, 0.3];
        const [x, y] = [a * along + c * up + e, b * along + d * up + f];
        if (x < left || x > right || y < top || y > bottom) return;
        places.push([x - left, y - top]);
        found++;
      },
    });
    return found;
  };
  const onImage = (_image: mupdf.Image, matrix: mupdf.Matrix) => {
    const [x0, y0, x1, y1] = areaIn([0, 0, 1, 1], matrix);
    const width = Math.min(x1, right) - Math.max(x0, left);
    const height = Math.min(y1, bottom) - Math.max(y0, top);
    // Some scanners cut a page into strips, so all of them count.
    if (width > 0 && height > 0) covered += width * height;
  };
  const device = new mu.Device({
    fillText: onText,
    strokeText: (text, _stroke, matrix) => {
      onText(text, matrix);
    },
    clipText: onText,
    clipStrokeText: (text, _stroke, matrix) => {
      onText(text, matrix);
    },
    ignoreText: (text, matrix) => {
      unseen += onText(text, matrix);
    },
    fillImage: onImage,
    fillImageMask: onImage,
  });
  try {
    page.runPageContents(device, mu.Matrix.identity);
    device.close();
  } finally {
    device.destroy();
  }
  const pictured = covered / Math.max((right - left) * (bottom - top), 1);
  return { state: stateOf(places.length - unseen, unseen, pictured), places };
}

function stateOf(seen: number, unseen: number, pictured: number): TextState {
  if (seen + unseen === 0) return 'none';
  const isScan = pictured >= SCANNED && seen < TEXT;
  if (unseen >= LAYER && (isScan || unseen > seen)) return 'layer';
  return isScan ? 'few' : 'text';
}
