import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { chosen, pictures } from './pages.mjs';

/**
 * Makes the light of a picture even before it is read: each dot is held against the brightest dots
 * around it, so that shadow and grey paper become white. Only the light: no turning, no sharpening.
 * The pictures get a folder of their own. Usage: node scripts/spikes/ocr/prepare.mjs [filters]
 */
export const prepared = `${pictures}-even`;

export function evenLight(pixels, width, height, stride, dpi) {
  // Squares of a twelfth of an inch: larger than a letter's stroke, smaller than a shadow.
  const side = Math.max(4, Math.round(dpi / 12));
  const [across, down] = [Math.ceil(width / side), Math.ceil(height / side)];
  let paper = new Float32Array(across * down);
  for (let row = 0; row < down; row++) {
    for (let column = 0; column < across; column++) {
      const seen = new Uint32Array(256);
      let count = 0;
      for (let y = row * side; y < Math.min(height, (row + 1) * side); y++)
        for (let x = column * side; x < Math.min(width, (column + 1) * side); x++, count++)
          seen[pixels[y * stride + x]]++;
      // The brightest tenth: noise makes single dots brighter than the paper is.
      let [value, above] = [255, 0];
      while (value > 0 && (above += seen[value]) < count / 10) value--;
      paper[row * across + column] = value;
    }
  }
  // A square inside of a large letter is dark: take the brightest near it, then the mean, for no edges.
  for (const [reach, join] of [
    [2, (values) => Math.max(...values)],
    [2, (values) => values.reduce((a, b) => a + b) / values.length],
  ]) {
    paper = paper.map((_, at) => {
      const [row, column] = [Math.floor(at / across), at % across];
      const near = [];
      for (let y = Math.max(0, row - reach); y <= Math.min(down - 1, row + reach); y++)
        for (let x = Math.max(0, column - reach); x <= Math.min(across - 1, column + reach); x++)
          near.push(paper[y * across + x]);
      return join(near);
    });
  }
  const at = (row, column) =>
    paper[
      Math.min(down - 1, Math.max(0, row)) * across + Math.min(across - 1, Math.max(0, column))
    ];
  for (let y = 0; y < height; y++) {
    const v = y / side - 0.5;
    const [row, b] = [Math.floor(v), v - Math.floor(v)];
    for (let x = 0; x < width; x++) {
      const u = x / side - 0.5;
      const [column, a] = [Math.floor(u), u - Math.floor(u)];
      const light =
        (1 - b) * ((1 - a) * at(row, column) + a * at(row, column + 1)) +
        b * ((1 - a) * at(row + 1, column) + a * at(row + 1, column + 1));
      const spot = y * stride + x;
      pixels[spot] = Math.min(255, (pixels[spot] * 255) / Math.max(20, light));
    }
  }
}

if (process.argv[1] === import.meta.filename) {
  mkdirSync(prepared, { recursive: true });
  for (const { dpi, state, id } of chosen()) {
    const file = path.join(prepared, `${id}.png`);
    if (existsSync(file)) continue;
    const source = path.join(pictures, `${id}.${state === 'clean' ? 'png' : 'jpg'}`);
    const colour = new mupdf.Image(readFileSync(source)).toPixmap();
    const grey = colour.convertToColorSpace(mupdf.ColorSpace.DeviceGray, false);
    evenLight(grey.getPixels(), grey.getWidth(), grey.getHeight(), grey.getStride(), dpi);
    writeFileSync(file, grey.asPNG());
  }
}
