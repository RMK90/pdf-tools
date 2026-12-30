import { fork } from 'node:child_process';
import * as mupdf from 'mupdf';
import { nodeTesseract } from '../../../apps/tool-frame/src/recognise/node.ts';
import { readPage } from '../../../apps/tool-frame/src/recognise/read-page.ts';
import { pale, reportPdf, reports, scanPdf, scans } from '../../../fixtures/scans.ts';
import { bookPages, rgba } from './samples.mjs';
import { scorePage } from './score.ts';

/**
 * How well pale print is read: made pages and pages of books whose ink is made paler, on clean paper and on
 * grey paper with noise. Prints the words that are missing and the numbers, in per cent.
 *
 *   node scripts/spikes/ocr/pale.mjs [ink,ink,...] [--pages]
 */
const PROCESSES = 6;
const inks = /^\d/.test(process.argv[2] ?? '')
  ? process.argv[2].split(',').map(Number)
  : [0, 100, 150, 170, 190, 205, 215];
const papers = { clean: { paper: 255, noise: 0 }, noisy: { paper: 232, noise: 8 } };

async function drawnPages(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const file = mupdf.Document.openDocument(bytes, 'application/pdf');
  return Array.from({ length: file.countPages() }, (_, page) =>
    rgba(
      file
        .loadPage(page)
        .toPixmap(mupdf.Matrix.scale(200 / 72, 200 / 72), mupdf.ColorSpace.DeviceRGB, false),
    ),
  );
}

async function pages() {
  const A4 = [595, 842];
  const made = scans
    .filter(({ isTurned }) => !isTurned)
    .map((scan) => async () => [
      {
        id: scan.name,
        lang: scan.languages,
        size: A4,
        drawn: (await drawnPages(scanPdf(scan)))[0],
      },
      scan.text,
    ]);
  const reported = reports.map((report) => async () => [
    {
      id: report.name,
      lang: report.languages,
      size: A4,
      drawn: (await drawnPages(reportPdf(report)))[0],
    },
    report.pages[0].map(({ text }) => text),
  ]);
  const books = bookPages.map((page) => async () => [
    { id: page.id, lang: ['ar'], size: page.size, drawn: page.draw(200) },
    page.lines,
  ]);
  return [...made, ...reported, ...books];
}

if (process.send === undefined) {
  const rows = [];
  await Promise.all(
    Array.from({ length: PROCESSES }, (_, at) => {
      const child = fork(import.meta.filename, [inks.join(','), String(at)]);
      child.on('message', (row) => rows.push(row));
      return new Promise((resolve, reject) => {
        child.on('exit', (code) =>
          code === 0 ? resolve() : reject(new Error(`Part ${at} failed`)),
        );
      });
    }),
  );
  const share = (some, a, b) => {
    const sum = (key) => some.reduce((all, row) => all + row[key], 0);
    return ((100 * sum(a)) / sum(b)).toFixed(1);
  };
  const byKind = Object.groupBy(rows, ({ kind, paper, ink }) => `${kind} ${paper} ${ink}`);
  console.table(
    Object.fromEntries(
      Object.entries(byKind)
        .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
        .map(([name, some]) => [
          name,
          {
            'words missing %': share(some, 'wordsMissing', 'words'),
            'words too many %': share(some, 'wordsExtra', 'words'),
            'numbers missing %': share(some, 'numbersMissing', 'numbers'),
            'named as poor': some.filter(({ unread }) => unread > 0.25).length,
            'nothing found': some.filter(({ nothing }) => nothing).length,
          },
        ]),
    ),
  );
  if (process.argv.includes('--pages'))
    for (const { id, paper, ink, words, wordsMissing, unread } of rows.toSorted(
      (a, b) => a.id.localeCompare(b.id) || a.paper.localeCompare(b.paper) || a.ink - b.ink,
    ))
      console.log(id, paper, ink, `${wordsMissing}/${words}`, unread.toFixed(2));
} else {
  const part = Number(process.argv[3]);
  const engines = {};
  let at = 0;
  for (const load of await pages()) {
    if (at++ % PROCESSES !== part) continue;
    const [{ id, lang, size, drawn }, lines] = await load();
    const engine = (engines[lang.join()] ??= await nodeTesseract(lang));
    for (const [paper, how] of Object.entries(papers))
      for (const ink of inks) {
        const read = readPage(
          engine,
          { page: 0, size, drawn: pale(drawn, { ink, ...how }) },
          lang[0],
        );
        const text = read.lines
          .map(({ words }) => words.map((word) => word.text).join(' '))
          .join('\n');
        process.send({
          id,
          kind: bookPages.some((page) => page.id === id) ? 'books' : 'made',
          paper,
          ink,
          unread: read.unread,
          nothing: read.nothing !== undefined,
          ...scorePage(lines, text),
        });
      }
  }
}
