import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { chosen, openPage, pictures } from './pages.mjs';
import { photo, poorScan } from './pictures.mjs';

/**
 * Draws the pages of the study as pictures. A clean one is a PNG in colour. The others are grey JPEGs.
 * Usage: node scripts/spikes/ocr/draw.mjs [--set=arabic] [--page=p1ar] [--dpi=200] [--state=bad]
 */
const QUALITY = 50;
mkdirSync(pictures, { recursive: true });
for (const { page, dpi, state, id } of chosen()) {
  const file = path.join(pictures, `${id}.${state === 'clean' ? 'png' : 'jpg'}`);
  if (existsSync(file)) continue;
  const space = state === 'clean' ? mupdf.ColorSpace.DeviceRGB : mupdf.ColorSpace.DeviceGray;
  const pixmap = openPage(page).toPixmap(mupdf.Matrix.scale(dpi / 72, dpi / 72), space, false);
  if (state !== 'clean') {
    const [width, height] = [pixmap.getWidth(), pixmap.getHeight()];
    const pixels = pixmap.getPixels();
    const stride = pixmap.getStride();
    const data = new Float32Array(width * height);
    for (let y = 0; y < height; y++)
      data.set(pixels.subarray(y * stride, y * stride + width), y * width);
    const worse = (state === 'bad' ? poorScan : photo)({ width, height, data }, dpi).data;
    for (let y = 0; y < height; y++)
      pixels.set(worse.subarray(y * width, (y + 1) * width), y * stride);
  }
  writeFileSync(file, state === 'clean' ? pixmap.asPNG() : pixmap.asJPEG(QUALITY, false));
  console.log(id, pixmap.getWidth(), pixmap.getHeight());
  pixmap.destroy();
}
