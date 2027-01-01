import type { RecogniserLanguage } from '../../../apps/tool-frame/src/recognise/languages.ts';
import { nodeTesseract } from '../../../apps/tool-frame/src/recognise/node.ts';
import {
  darkened,
  dpiOf,
  evenLight,
  greyOf,
} from '../../../apps/tool-frame/src/recognise/picture.ts';
import { piecesOf } from '../../../apps/tool-frame/src/recognise/pieces.ts';
import { readPage } from '../../../apps/tool-frame/src/recognise/read-page.ts';
import {
  drawnPage,
  filesOf,
  openPdf,
  pageOf,
  sizeOf,
  type ScanSet,
  type ScanState,
} from '../word/scan-pages.ts';

/**
 * How full of specks scanned pages are, and how long the fullest ones take (docs/tools/recognition.md, "Pages
 * full of noise"). Run it after a change of "pieces.ts" or of the two limits in "read-page.ts". It looks at 1,274
 * pictures of pages, and reads those with more than 30,000 pieces, half of what counts as noisy. Seconds are those of the processor. With
 * "--count" it reads none.
 *
 *   PDF_TOOLS_FILES=<main> node scripts/spikes/ocr/noisy-pages.ts [--count]
 */
const FROM = 30_000;
const reads = !process.argv.includes('--count');

const share = (all: readonly number[], of: number) =>
  all.toSorted((a, b) => a - b)[Math.min(all.length - 1, Math.floor(all.length * of))] ?? 0;
const seconds = () => process.cpuUsage().user / 1e6;
const readers = new Map<string, ReturnType<typeof nodeTesseract>>();
const readerOf = (language: RecogniserLanguage) => {
  const own = readers.get(language) ?? nodeTesseract([language]);
  readers.set(language, own);
  return own;
};

const sets: readonly ScanSet[] = ['public', 'real', 'public-aside', 'real-aside'];
const states: readonly ScanState[] = ['clean', 'poor'];
const [counting, reading]: [number[], number[]] = [[], []];
for (const state of states) {
  const [grey, even]: [number[], number[]] = [[], []];
  for (const set of sets)
    for (const { name, file, pages, language = 'en' } of filesOf(set)) {
      const document = openPdf(file);
      for (const number of pages(document.countPages())) {
        const page = pageOf(document, number);
        const [size, drawn] = [sizeOf(page), drawnPage(page, state)];
        const dpi = dpiOf(drawn, size);
        const own = greyOf(drawn);
        const light = evenLight(own, dpi);
        const from = performance.now();
        const pieces = piecesOf(own);
        counting.push(performance.now() - from);
        const inEven = piecesOf(darkened(light, dpi) ?? light);
        grey.push(pieces);
        even.push(inEven);
        if (!reads || Math.max(pieces, inEven) <= FROM) continue;
        const reader = await readerOf(language);
        const before = seconds();
        const read = readPage(reader, { page: number, size, drawn }, language);
        const took = seconds() - before;
        reading.push(took);
        const words = read.lines.flatMap((line) => line.words).length;
        console.log(
          [
            `${set} ${name} ${String(number + 1)} ${state}: ${String(pieces)} and ${String(inEven)} pieces`,
            `${took.toFixed(1)} s, ${String(words)} words, unread ${read.unread.toFixed(2)}`,
            read.nothing ?? '',
          ].join('; '),
        );
      }
      document.destroy();
    }
  for (const [what, all] of [
    ['as it is', grey],
    ['with even light', even],
  ] as const)
    console.log(
      `${state}, ${what}: ${[0.5, 0.95, 0.99, 1].map((of) => String(share(all, of))).join(', ')} pieces (half, 95%, 99%, most of ${String(all.length)})`,
    );
}
console.log(
  `counting: ${share(counting, 0.5).toFixed(0)} ms in the middle, ${share(counting, 1).toFixed(0)} ms at most`,
);
if (reads)
  console.log(
    `${String(reading.length)} pages with more: ${share(reading, 0.5).toFixed(0)} s in the middle, ${share(reading, 1).toFixed(0)} s at most`,
  );
