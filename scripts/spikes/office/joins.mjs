import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import * as mupdf from 'mupdf';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { files } from './paths.mjs';

/**
 * Word often keeps one word in two pieces ("runs"). Do the letters of an Arabic word still join there?
 * Without arguments: makes made/joins.docx and counts such words in the public files.
 * With folders of "out": how wide each line came out, beside the line kept in one piece.
 *   node scripts/spikes/office/joins.mjs
 *   node scripts/spikes/office/run.mjs --engine=ream --isolation=none --files=joins.docx
 *   node scripts/spikes/office/joins.mjs ream-chromium matbee-chromium
 */
const WORDS = [
  ['المت', 'علقة'],
  ['ال', 'أسر'],
  ['مست', 'شفى'],
  ['التع', 'ليم'],
];
/** Letters that join to the one after them. */
const JOINS = /[بتثجحخسشصضطظعغفقكلمنهيئ]$/;
const folders = process.argv.slice(2);
if (folders.length === 0) {
  const parts = unzipSync(readFileSync(path.join(files, 'made', 'arabic.docx')));
  const run = (text, more = '') =>
    `<w:r><w:rPr><w:rFonts w:cs="Traditional Arabic"/>${more}<w:szCs w:val="40"/><w:rtl/></w:rPr><w:t>${text}</w:t></w:r>`;
  const line = (runs) => `<w:p><w:pPr><w:bidi/></w:pPr>${runs}</w:p>`;
  const body = WORDS.map(
    ([a, b]) =>
      line(run(a + b)) + line(run(a) + run(b)) + line(run(a) + run(b, '<w:color w:val="C00000"/>')),
  ).join('');
  const xml = strFromU8(parts['word/document.xml']);
  const head = xml.slice(0, xml.indexOf('<w:body>') + 8);
  const end = xml.slice(xml.lastIndexOf('<w:sectPr'));
  parts['word/document.xml'] = strToU8(head + body + end);
  writeFileSync(path.join(files, 'made', 'joins.docx'), zipSync(parts));
  let documents = 0;
  let split = 0;
  let alike = 0;
  const names = readdirSync(path.join(files, 'real')).filter((name) => name.startsWith('ar-'));
  for (const name of names) {
    const text = strFromU8(
      unzipSync(readFileSync(path.join(files, 'real', name)))['word/document.xml'],
    );
    let count = 0;
    for (const paragraph of text.split('</w:p>')) {
      const runs = [...paragraph.matchAll(/<w:r(?: [^>]*)?>(.*?)<\/w:r>/gs)]
        .map(([, inside]) => ({
          text: [...inside.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)]
            .map(([, each]) => each)
            .join(''),
          format: /<w:rPr>.*?<\/w:rPr>/s.exec(inside)?.[0] ?? '',
        }))
        .filter((each) => each.text !== '');
      runs.slice(1).forEach((each, i) => {
        if (!JOINS.test(runs[i].text) || !/^[\u0621-\u064a]/.test(each.text)) return;
        count += 1;
        if (each.format === runs[i].format) alike += 1;
      });
    }
    split += count;
    if (count > 0) documents += 1;
  }
  console.log(
    `${split} words in pieces, in ${documents} of ${names.length} public Arabic files; the two pieces have the same format in ${alike}`,
  );
}
for (const folder of folders) {
  const file = path.join(files, 'out', folder, 'joins.docx.pdf');
  if (!existsSync(file)) continue;
  const page = mupdf.Document.openDocument(readFileSync(file), 'application/pdf').loadPage(0);
  // The first line is the header of the page.
  const widths = linesOf(page).slice(1);
  WORDS.forEach(([a, b], i) => {
    const [whole, two, coloured] = widths.slice(i * 3, i * 3 + 3);
    console.log(
      `${folder} ${a}|${b}: whole ${whole}, in two pieces ${two}, second piece in colour ${coloured}`,
    );
  });
}
/** The width of the ink of each line, in pixels at 4 times the size. */
function linesOf(page) {
  const picture = page.toPixmap(mupdf.Matrix.scale(4, 4), mupdf.ColorSpace.DeviceGray, false);
  const [w, h, pixels] = [picture.getWidth(), picture.getHeight(), picture.getPixels()];
  const lines = [];
  let open;
  for (let y = 0; y < h; y++) {
    const row = pixels.subarray(y * w, y * w + w);
    const first = row.findIndex((v) => v < 160);
    if (first < 0) {
      if (open && y - open.last > 12) {
        lines.push(open);
        open = undefined;
      }
      continue;
    }
    const last = row.findLastIndex((v) => v < 160);
    open = { from: Math.min(open?.from ?? w, first), to: Math.max(open?.to ?? 0, last), last: y };
  }
  if (open) lines.push(open);
  return lines.map(({ from, to }) => to - from);
}
