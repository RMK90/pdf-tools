import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import * as mupdf from 'mupdf';
import { nodeTesseract } from '../../../apps/tool-frame/src/recognise/node.ts';
import { DPI } from '../../../apps/tool-frame/src/recognise/picture.ts';
import { readPage } from '../../../apps/tool-frame/src/recognise/read-page.ts';
import { onPage } from '../../../packages/reading/src/index.ts';

/**
 * Reads the real Arabic scans of "real-scans.txt" and makes a page where a person marks each line right or
 * wrong. It opens by double click and asks no network. Nothing here counts by itself what is right.
 *
 *   node scripts/spikes/ocr/real.mjs <folder with "real" and "owner"> <folder for ocr.html> [--text]
 *
 * Every page of a PDF in "owner" is read too, up to ten of each file.
 */
const [files, out] = [path.resolve(process.argv[2]), path.resolve(process.argv[3])];
const listed = readFileSync(new URL('real-scans.txt', import.meta.url), 'utf8')
  .split('\n')
  .filter((line) => line.includes('|') && !line.startsWith('#'))
  .map((line) => line.split('|').map((part) => part.trim()))
  .map(([name, page, , publisher]) => ({
    name,
    file: path.join(files, 'real', name, `${name}.pdf`),
    pages: [Number(page) - 1],
    publisher,
  }));
const own = path.join(files, 'owner');
const owners = (existsSync(own) ? readdirSync(own) : [])
  .filter((name) => /\.pdf$/i.test(name))
  .map((name) => ({ name, file: path.join(own, name), pages: undefined, publisher: '' }));

const tesseract = await nodeTesseract(['ar']);
const engine = createMupdfEngine();
const pictures = path.join(out, 'ocr-pictures');
mkdirSync(pictures, { recursive: true });
const pages = [];
for (const { name, file, pages: wanted, publisher } of [...owners, ...listed]) {
  if (!existsSync(file)) {
    console.log(`${name} is not there`);
    continue;
  }
  const document = engine.open(bytesSource(new Uint8Array(readFileSync(file))));
  const sizes = engine.pageSizes(document);
  for (const page of wanted ?? sizes.map((_, at) => at).slice(0, 10)) {
    const drawn = engine.renderPage(document, page, DPI / 72);
    const read = readPage(tesseract, { page, size: sizes[page], drawn }, 'ar');
    const id = `${owners.length > 0 && publisher === '' ? `owner-${pages.length + 1}` : name}-${page + 1}`;
    writeFileSync(path.join(pictures, `${id}.jpg`), jpeg(drawn));
    const lines = read.lines.map((line) => {
      const [x0, y0, x1, y1] = line.box;
      const corners = [
        [x0, y0],
        [x1, y0],
        [x0, y1],
        [x1, y1],
      ].map((corner) => onPage(read, corner));
      const [across, down] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
      const box = [Math.min(...across), Math.min(...down), Math.max(...across), Math.max(...down)];
      return { text: line.words.map(({ text }) => text).join(' '), box: box.map(Math.round) };
    });
    pages.push({
      id,
      name,
      page: page + 1,
      publisher,
      size: [read.width, read.height],
      poor: read.unread > 0.25,
      lines,
    });
    console.log(id, lines.length, 'lines, outside of words', read.unread.toFixed(3));
    if (process.argv.includes('--text')) console.log(lines.map(({ text }) => text).join('\n'));
  }
}
engine.closeAll();
const template = readFileSync(new URL('real-template.html', import.meta.url), 'utf8');
const data = JSON.stringify(pages).replaceAll('<', '\\u003c');
writeFileSync(
  path.join(out, 'ocr.html'),
  template.replace('/*PAGES*/ []', () => data),
);

function jpeg({ width, height, pixels }) {
  const sheet = new mupdf.Pixmap(mupdf.ColorSpace.DeviceGray, [0, 0, width, height], false);
  const [stride, dots] = [sheet.getStride(), sheet.getPixels()];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) dots[y * stride + x] = pixels[(y * width + x) * 4 + 1];
  return sheet.asJPEG(70, false);
}
