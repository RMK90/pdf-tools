import { fork } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { nodeTesseract } from '../../../apps/tool-frame/src/recognise/node.ts';
import { readPage } from '../../../apps/tool-frame/src/recognise/read-page.ts';
import { kept } from './kept.mjs';
import { main } from './pages.mjs';
import { bookPages, rgba, scanPages } from './samples.mjs';

/**
 * Reads Arabic pages and keeps each line with its words, places and doubts, to see what a rule does. "scans"
 * and "books" are the pages of compare.mjs; "others" are pages of the same files that no rule was made on;
 * "public" draws the Arabic files of the study, whose own text is the truth.
 *
 *   node scripts/spikes/ocr/other-pages.mjs <scans|books|others|public> <file for the lines>
 *
 * What the engine said is kept in the folder "engine" beside that file, so a second run after a change of the
 * rules takes seconds. Empty the folder after a change of what the engine is asked.
 */
const PROCESSES = 4;
const DPI = 200;
const [, , what, out] = process.argv;

const drawnFrom = (file, page) => {
  const open = () =>
    mupdf.Document.openDocument(readFileSync(file), 'application/pdf').loadPage(page);
  const [left, top, right, bottom] = open().getBounds();
  return {
    size: [right - left, bottom - top],
    draw: (dpi) =>
      rgba(
        open().toPixmap(mupdf.Matrix.scale(dpi / 72, dpi / 72), mupdf.ColorSpace.DeviceRGB, false),
      ),
  };
};
const pagesIn = (file) =>
  mupdf.Document.openDocument(readFileSync(file), 'application/pdf').countPages();

/** Up to six pages of each scan, spread over the file, without the one that has a truth. */
function others() {
  return scanPages.flatMap(({ id, file, page: known }) => {
    const count = pagesIn(file);
    const step = Math.max(1, Math.floor(count / 7));
    const pages = Array.from({ length: 7 }, (_, at) => at * step)
      .filter((page) => page < count && page !== known)
      .slice(0, 6);
    return pages.map((page) => ({ id: `${id}-${page + 1}`, ...drawnFrom(file, page) }));
  });
}
function publicPages() {
  const folder = path.join(main, 'arabic-check/s37/ar');
  return readdirSync(folder)
    .filter((name) => name.endsWith('.oneform.pdf'))
    .flatMap((name) => {
      const file = path.join(folder, name);
      const count = pagesIn(file);
      return [1, 3, 5]
        .filter((page) => page < count)
        .map((page) => ({ id: `${name.split('.')[0]}-${page + 1}`, ...drawnFrom(file, page) }));
    });
}
const pages = { scans: () => scanPages, books: () => bookPages, others, public: publicPages }[
  what
]();

if (process.send === undefined) {
  const folder = path.join(path.dirname(path.resolve(out)), 'engine');
  mkdirSync(folder, { recursive: true });
  const rows = [];
  await Promise.all(
    Array.from({ length: PROCESSES }, (_, at) => {
      const child = fork(import.meta.filename, [what, String(at), folder]);
      child.on('message', (row) => rows.push(row));
      return new Promise((resolve, reject) => {
        child.on('exit', (code) =>
          code === 0 ? resolve() : reject(new Error(`Part ${at} failed`)),
        );
      });
    }),
  );
  rows.sort((a, b) => a.at - b.at);
  writeFileSync(out, JSON.stringify(rows, undefined, 1));
  console.log(rows.length, 'pages');
} else {
  const tesseract = await nodeTesseract(['ar']);
  for (const [at, page] of pages.entries()) {
    if (at % PROCESSES !== Number(out)) continue;
    const { size } = page;
    const { engine, save } = kept(tesseract, path.join(process.argv[4], `${page.id}.json`));
    const read = readPage(engine, { page: 0, size, drawn: page.draw(DPI) }, 'ar');
    save();
    process.send({ at, id: page.id, size, ...read });
  }
}
