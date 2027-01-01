import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { areaIn, type Area } from '../../../packages/pdf-core/src/redact/shapes.ts';
import { bytesOfFile, listed } from '../edit-text/files.ts';
import { own } from './count.ts';

/**
 * Pictures of pages to look at with one's own eyes: twenty on which count.ts found a drawing made of lines,
 * with a red frame around it, and 42 of the pages on which it found none, evenly spread. Writes
 * spike-files/s46-images/drawings/*.png.
 */
interface Kept {
  readonly name: string;
  readonly pages: number;
  readonly drawings: readonly { page: number; area: Area }[];
}
const results = JSON.parse(readFileSync(path.join(own, 'count.json'), 'utf8')) as Kept[];
const files = new Map(listed().map((one) => [one.name, one]));
const folder = path.join(own, 'drawings');
mkdirSync(folder, { recursive: true });

const found = results.flatMap(({ name, drawings }) => drawings.map((one) => ({ name, ...one })));
const none = results.flatMap(({ name, pages, drawings }) =>
  Array.from({ length: pages }, (_, page) => ({ name, page, area: undefined })).filter(
    ({ page }) => !drawings.some((one) => one.page === page),
  ),
);
const spread = <T>(items: readonly T[], count: number) =>
  Array.from(
    { length: count },
    (_, nth) => items[Math.floor(((nth + 0.5) * items.length) / count)],
  );

for (const [kind, list] of [
  ['found', spread(found, 20)],
  ['none', spread(none, 42)],
] as const)
  for (const [nth, one] of list.entries()) {
    const file = one === undefined ? undefined : files.get(one.name);
    if (one === undefined || file === undefined) continue;
    const document = new mupdf.PDFDocument(bytesOfFile(file));
    const page = document.loadPage(one.page);
    const pixmap = page.toPixmap(mupdf.Matrix.scale(0.6, 0.6), mupdf.ColorSpace.DeviceRGB);
    if (one.area !== undefined) {
      const device = new mupdf.DrawDevice(mupdf.Matrix.scale(0.6, 0.6), pixmap);
      const [x0, y0, x1, y1] = areaIn(one.area, page.getTransform());
      const frame = new mupdf.Path();
      frame.rect(x0, y0, x1, y1);
      device.strokePath(
        frame,
        new mupdf.StrokeState({ lineWidth: 4, lineCap: 'Butt', lineJoin: 'Miter', miterLimit: 10 }),
        mupdf.Matrix.identity,
        mupdf.ColorSpace.DeviceRGB,
        [1, 0, 0],
        1,
      );
      device.close();
    }
    writeFileSync(path.join(folder, `${kind}-${String(nth).padStart(2, '0')}.png`), pixmap.asPNG());
  }
