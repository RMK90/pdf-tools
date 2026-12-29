import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { DPI } from '../../../apps/tool-frame/src/recognise/picture.ts';
import { bytesSource, createMupdfEngine } from '../../../packages/pdf-core/src/node.ts';
import { wordsOf } from '../../../packages/pdf-core/src/text/words.ts';
import { photo, poorScan } from '../ocr/pictures.mjs';

/**
 * The pages of the study docs/studies/arabic-digits.md, what stands on them and where. Only the pages of
 * "choose" were looked at while rules were made; those of "judge" say how good the rules are.
 */
export const main = process.env.PDF_TOOLS_FILES ?? 'C:/Users/User/Documents/Projects/pdf-tools';
const publicFiles = process.env.PUBLIC_FILES ?? path.join(main, 'public-files');
/** Models, fonts and everything that is made from them. Git ignores it. */
export const store = path.join(main, 'spike-files/digits');
export const kept = (...names) => {
  const folder = path.join(store, ...names);
  mkdirSync(folder, { recursive: true });
  return folder;
};
export const states = ['clean', 'bad', 'photo'];

const range = (from, to, step = 1) =>
  Array.from({ length: Math.ceil((to - from) / step) }, (_, at) => from + at * step);

const files = {
  a76: { file: /A76-4-ar/, isRepaired: true },
  constitution: { file: /onstitution.*ar|ar.*onstitution/, isRepaired: true },
  b144: { file: /B144-5-ar/, folder: 'arabic-tables' },
  ca: { file: /ca9692ar/ },
  cb: { file: /cb4474ar/ },
};
const publicPages = [
  ['choose', 'a76', range(0, 47)],
  ['choose', 'ca', [20, 25, 30, 41, 55, ...range(60, 72, 2)]],
  ['choose', 'cb', [20, 25, 30, 41, 55, ...range(60, 72, 2)]],
  ['judge', 'a76', range(47, 65)],
  ['judge', 'constitution', range(0, 18)],
  ['judge', 'b144', range(1, 96, 4)],
  ['judge', 'ca', range(72, 84, 2)],
  ['judge', 'cb', range(72, 84, 2)],
].flatMap(([part, key, numbers]) =>
  numbers.map((page) => ({ part, key, page, id: `${key}-${page}` })),
);

/** Fonts of Windows, which no reader of ours was made from, and which we may not hand on. */
export const madeFonts = {
  choose: ['Times New Roman', 'Andalus'],
  judge: [
    'Arial',
    'Tahoma',
    'Traditional Arabic',
    'Simplified Arabic',
    'Sakkal Majalla',
    'Segoe UI',
    'Dubai',
    'Arabic Typesetting',
  ],
};
const madePages = Object.entries(madeFonts).flatMap(([part, fonts]) =>
  fonts.map((font) => ({ part, key: 'made', font, id: `made-${font.replaceAll(' ', '')}` })),
);
export const pages = [...publicPages, ...madePages];

const documents = new Map();
async function opened(key) {
  const known = documents.get(key);
  if (known) return known;
  const { file: name, folder = '', isRepaired } = files[key];
  const within = path.join(publicFiles, folder);
  const file = readdirSync(within).find((one) => name.test(one));
  let bytes = new Uint8Array(readFileSync(path.join(within, file)));
  if (isRepaired) {
    const engine = createMupdfEngine();
    const result = engine.repairArabic(engine.open(bytesSource(bytes)));
    if (result.file === undefined) throw new Error(`${file} was not repaired: ${result.outcome}`);
    bytes = new Uint8Array(await result.file.arrayBuffer());
  }
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  const one = { document, words: wordsOf(document, () => undefined) };
  documents.set(key, one);
  return one;
}

/** A page at 200 dpi in one state, with its words: { size, drawn, words: [{ text, box }] }, in points. */
export async function pageIn({ key, page, id }, state) {
  if (key === 'made') {
    const folder = kept('made');
    const { size, words } = JSON.parse(readFileSync(path.join(folder, `${id}.json`), 'utf8'));
    const picture = new mupdf.Image(readFileSync(path.join(folder, `${id}.png`))).toPixmap();
    return { size, words, drawn: drawn(picture, state) };
  }
  const { document, words } = await opened(key);
  const loaded = document.loadPage(page);
  const [left, top, right, bottom] = loaded.getBounds();
  const size = [right - left, bottom - top];
  const matrix = mupdf.Matrix.scale(DPI / 72, DPI / 72);
  return {
    size,
    words: (words[page] ?? []).map(({ text, box }) => ({
      text,
      box: [
        box.x * size[0],
        box.y * size[1],
        (box.x + box.width) * size[0],
        (box.y + box.height) * size[1],
      ],
    })),
    drawn: drawn(loaded.toPixmap(matrix, mupdf.ColorSpace.DeviceRGB, false), state),
  };
}

/** Clean, or grey, made worse and packed as a JPG, as in the study of S38. */
function drawn(pixmap, state) {
  const [width, height] = [pixmap.getWidth(), pixmap.getHeight()];
  let from = pixmap;
  if (state !== 'clean') {
    const grey = pixmap.convertToColorSpace(mupdf.ColorSpace.DeviceGray, false);
    const [stride, pixels] = [grey.getStride(), grey.getPixels()];
    const data = new Float32Array(width * height);
    for (let y = 0; y < height; y++)
      data.set(pixels.subarray(y * stride, y * stride + width), y * width);
    const worse = (state === 'bad' ? poorScan : photo)({ width, height, data }, DPI).data;
    for (let y = 0; y < height; y++)
      pixels.set(worse.subarray(y * width, (y + 1) * width), y * stride);
    const image = new mupdf.Image(grey.asJPEG(50, false));
    from = image.toPixmap();
    // The engine frees nothing by itself while a loop does not wait.
    for (const one of [image, grey, pixmap]) one.destroy();
  }
  const [stride, parts, dots] = [from.getStride(), from.getNumberOfComponents(), from.getPixels()];
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      for (let colour = 0; colour < 3; colour++)
        pixels[(y * width + x) * 4 + colour] =
          dots[y * stride + x * parts + Math.min(colour, parts - 1)];
  from.destroy();
  return { width, height, pixels };
}

/** Where a place in a worsened picture comes from, as "pictures.mjs" does it. All in dots. */
const sources = {
  clean: () => (x, y) => [x, y],
  bad: ({ width, height }) => {
    const [sin, cos] = [Math.sin, Math.cos].map((f) => f((1.5 * Math.PI) / 180));
    const [cx, cy] = [width / 2, height / 2];
    return (x, y) => [cx + (x - cx) * cos + (y - cy) * sin, cy - (x - cx) * sin + (y - cy) * cos];
  },
  photo:
    ({ width, height }) =>
    (x, y) => {
      const [a, b] = [x / width - 0.5, y / height - 0.5];
      const depth = 1 + 0.1 * b + 0.05 * a;
      const [u, v] = [(a * 1.08 + 0.035 * b) / depth, (b * 1.08 - 0.035 * a) / depth];
      const bend = (5 * DPI) / 72 / height;
      return [(u + 0.5) * width, (v + 0.5 + bend * Math.sin((u + 0.5) * Math.PI * 1.5)) * height];
    },
};

/** From a box on the level page, in dots, to the box of the same place on the page as it was, in points. */
export function sourceBox(state, picture, slant, [x0, y0, x1, y1]) {
  const { width, height } = picture;
  const from = sources[state](picture);
  const angle = (slant * Math.PI) / 180;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  // The middles of the sides: the corners of a leaning box would make it taller.
  const [left, right, top, bottom] = [
    [x0, (y0 + y1) / 2],
    [x1, (y0 + y1) / 2],
    [(x0 + x1) / 2, y0],
    [(x0 + x1) / 2, y1],
  ].map(([x, y]) => {
    const [across, down] = [x - width / 2, y - height / 2];
    return from(width / 2 + across * cos - down * sin, height / 2 + across * sin + down * cos);
  });
  const scale = 72 / DPI;
  return [left[0] * scale, top[1] * scale, right[0] * scale, bottom[1] * scale];
}
