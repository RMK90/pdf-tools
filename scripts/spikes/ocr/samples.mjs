import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import * as mupdf from 'mupdf';
import { main } from './pages.mjs';

/** Outside the repository: a folder for each page, with its picture and with what stands there. */
const books = path.join(main, 'spike-files/ocr/openarabic');

/** A picture as RGBA with the dots of the reader, from a page or an image drawn at a number of dots. */
export function rgba(pixmap) {
  const [width, height] = [pixmap.getWidth(), pixmap.getHeight()];
  const [stride, parts, from] = [
    pixmap.getStride(),
    pixmap.getNumberOfComponents(),
    pixmap.getPixels(),
  ];
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      for (let colour = 0; colour < 3; colour++)
        pixels[(y * width + x) * 4 + colour] =
          from[y * stride + x * parts + Math.min(colour, parts - 1)];
  pixmap.destroy();
  return { width, height, pixels };
}

/** The seven pages of printed books of "real-scans.txt", as pictures of 300 dots to an inch. */
export const bookPages = ['bayhaqi', 'muctamad', 'irshad', 'nujum', 'jahiz', 'bidaya', 'imama']
  .map((name) => {
    const file = ['tif', 'png']
      .map((end) => path.join(books, name, `${name}.${end}`))
      .find((one) => existsSync(one));
    if (file === undefined) return undefined;
    const image = new mupdf.Image(readFileSync(file));
    const [width, height] = [image.getWidth(), image.getHeight()];
    return {
      id: name,
      group: 'book',
      size: [(width * 72) / 300, (height * 72) / 300],
      own: [width, height],
      lines: readFileSync(path.join(books, name, `${name}.txt`), 'utf8')
        .trim()
        .split('\n'),
      draw(dpi) {
        const [across, down] = [Math.round((width * dpi) / 300), Math.round((height * dpi) / 300)];
        const sheet = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, across, down], false);
        sheet.clear(255);
        const device = new mupdf.DrawDevice(mupdf.Matrix.identity, sheet);
        device.fillImage(image, [across, 0, 0, down, 0, 0], 1);
        device.close();
        return rgba(sheet);
      },
    };
  })
  .filter((one) => one !== undefined);

/** The engine as we ship it, without a step of ours. */
export async function bareEngine(code = 'ara') {
  const require = createRequire(
    new URL('../../../apps/tool-frame/src/recognise/node.ts', import.meta.url),
  );
  const start = require('tesseract.js-core/tesseract-core-simd-lstm.js');
  const core = await start({ print() {}, printErr() {} });
  core.FS.writeFile(
    `${code}.traineddata`,
    gunzipSync(
      readFileSync(
        require.resolve(`@tesseract.js-data/${code}/4.0.0_best_int/${code}.traineddata.gz`),
      ),
    ),
  );
  const api = new core.TessBaseAPI();
  if (api.Init(null, code, 1) !== 0) throw new Error('A language did not load');
  return { core, api };
}

/** The 13 scans of "real-scans.txt" that are pages of public files. */
export const scanPages = readFileSync(new URL('real-scans.txt', import.meta.url), 'utf8')
  .split('\n')
  .filter((line) => /^[\w-]+ \| \d+ \|/.test(line))
  .map((line) => line.split(' | '))
  .map(([name, page]) => ({
    id: name,
    group: 'scan',
    file: path.join(main, 'spike-files/ocr/real', name, `${name}.pdf`),
    page: Number(page) - 1,
  }))
  .filter(({ file }) => existsSync(file))
  .map((one) => {
    const open = () =>
      mupdf.Document.openDocument(readFileSync(one.file), 'application/pdf').loadPage(one.page);
    return {
      ...one,
      get size() {
        const [left, top, right, bottom] = open().getBounds();
        return [right - left, bottom - top];
      },
      draw: (dpi) =>
        rgba(
          open().toPixmap(
            mupdf.Matrix.scale(dpi / 72, dpi / 72),
            mupdf.ColorSpace.DeviceRGB,
            false,
          ),
        ),
    };
  });
