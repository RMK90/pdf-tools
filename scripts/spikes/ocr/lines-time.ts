import { drawnLines } from '../../../apps/tool-frame/src/recognise/drawn-lines.ts';
import { DPI, dpiOf, evenLight, greyOf } from '../../../apps/tool-frame/src/recognise/picture.ts';
import { unreadShare } from '../../../apps/tool-frame/src/recognise/unread.ts';
import { drawnPage, filesOf, openPdf, pageOf, sizeOf } from '../word/scan-pages.ts';

/**
 * How long it takes to look for the lines on scanned pages (docs/tools/scan-to-excel.md). It runs in Node, on two
 * pages of each scanned file, five times each, and takes about a minute. Reading a page takes a second or more.
 *
 *   PDF_TOOLS_FILES=<main> node scripts/spikes/ocr/lines-time.ts
 */
const TIMES = 5;
const PAGES = 2;

const middleOf = (all: readonly number[]) =>
  all.toSorted((a, b) => a - b)[Math.floor(all.length / 2)] ?? 0;
const timed = (work: () => unknown): number => {
  const all = Array.from({ length: TIMES }, () => {
    const from = performance.now();
    work();
    return performance.now() - from;
  });
  return middleOf(all);
};

const [lines, unread, memory]: [number[], number[], number[]] = [[], [], []];
for (const { file, pages } of filesOf('real')) {
  const document = openPdf(file);
  for (const number of pages(document.countPages()).slice(0, PAGES)) {
    const page = pageOf(document, number);
    const [size, drawn] = [sizeOf(page), drawnPage(page, 'clean')];
    const dpi = dpiOf(drawn, size);
    const light = evenLight(greyOf(drawn), dpi);
    const before = process.memoryUsage();
    lines.push(timed(() => drawnLines(light, { size, dpi, slant: 0, words: [] })));
    const after = process.memoryUsage();
    memory.push(after.heapUsed + after.arrayBuffers - before.heapUsed - before.arrayBuffers);
    unread.push(timed(() => unreadShare(light, { dpi, slant: 0, boxes: [] })));
  }
  document.destroy();
}
const say = (what: string, all: readonly number[]) => {
  const [middle, most] = [middleOf(all), Math.max(...all)].map((one) => one.toFixed(1));
  console.log(`${what}: ${middle ?? ''} ms in the middle, ${most ?? ''} ms at most`);
};
console.log(`${String(lines.length)} pages at ${String(DPI)} dots per inch`);
say('looking for lines', lines);
say('print outside of words, a second time', unread);
console.log(`memory after five times: ${(Math.max(...memory) / 1e6).toFixed(1)} MB at most`);
