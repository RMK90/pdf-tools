import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { officeTexts } from '../../fixtures/letters-invoices.ts';
import { inFonts } from '../../fixtures/office.ts';
import type { OwnFontFiles } from '../../packages/pdf-core/src/lines/own-fonts.ts';
import { PdfLines } from '../../packages/pdf-core/src/lines/pdf-lines.ts';
import { fontFiles, lineFontFiles } from '../../packages/pdf-core/src/text/font-files.ts';
import { mapLineFonts } from '../../packages/pdf-core/src/text/line-font-set.ts';
import { bytesOfFile, listed } from '../spikes/edit-text/files.ts';

/**
 * Ten lines that went into a font of ours, before and after, for a person to look at (docs/tools/edit-pdf-line.md).
 * The letters and invoices are set in the fonts of Windows, of which only pictures are kept.
 *
 *   PDF_TOOLS_FILES=<main folder> node scripts/public-files/own-font-pictures.ts <folder> [<pictures of near.ts>]
 */
const [out, near] = process.argv.slice(2);
if (out === undefined) throw new Error('Name a folder');
mkdirSync(out, { recursive: true });

const WINDOWS = 'C:/Windows/Fonts';
const made = [
  ['Arial', 'arial', 'arialbd', 'letter-en', '12 March 2026'],
  ['Times New Roman', 'times', 'timesbd', 'letter-de', 'Frau Sabine Vogel'],
  ['Calibri', 'calibri', 'calibrib', 'letter-fr', 'Madame Claire Dupont'],
  ['Georgia', 'georgia', 'georgiab', 'letter-es', 'Cambio de horario de las clases'],
  ['Segoe UI', 'segoeui', 'segoeuib', 'invoice-en', '28 February 2026'],
  ['Verdana', 'verdana', 'verdanab', 'invoice-pt', 'Bolo de maçã'],
] as const;
const real = [
  [
    'www-federalreserve-gov-monetarypolicy',
    'offering rate of 5.3 percent',
    'rate of 5.3',
    'rate of 8.3',
  ],
  ['www-irs-gov-pub-irs-pdf-f8822-pdf', '6a Your old address', '6a Your', '9a Your'],
  [
    'www-uscis-gov-sites-default-files-document-forms-i-9-pdf',
    'alternative procedure authorized',
    'alternative',
    'Authorized',
  ],
  ['fr-insee-2024', 'En juillet 2024, les prix', '2024', '5024'],
] as const;

const font = (title: string, file: string) => ({
  ...{ font: new mupdf.Font(title, readFileSync(file)), title, stem: 80 },
});
const own: OwnFontFiles = {
  text: {
    latin: font('NotoSans-Regular', fontFiles.latin),
    latinBold: font('NotoSans-Bold', fontFiles.latinBold),
  },
  lines: mapLineFonts(lineFontFiles, (file) => new Uint8Array(readFileSync(file))),
};
const opened = (bytes: Uint8Array) => new mupdf.PDFDocument(bytes);

/** The line with what stands around it. */
function pictureOf(bytes: Uint8Array, page: number, [x, y]: readonly [number, number]): Uint8Array {
  const [SCALE, WIDE, HIGH] = [2.4, 330, 92];
  const at = opened(bytes).loadPage(page);
  const [x0, y0, x1] = at.getBounds();
  const left = Math.min(Math.max(x0, x0 + x - 24), Math.max(x0, x1 - WIDE));
  const top = Math.max(y0, y0 + y - HIGH / 2);
  const area: mupdf.Rect = [0, 0, WIDE * SCALE, HIGH * SCALE];
  const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, area, false);
  pixmap.clear(255);
  const device = new mupdf.DrawDevice(mupdf.Matrix.identity, pixmap);
  at.run(device, [SCALE, 0, 0, SCALE, -left * SCALE, -top * SCALE]);
  device.close();
  return pixmap.asPNG();
}

const rows: string[] = [];
const escaped = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
function add(
  what: string,
  bytes: Uint8Array,
  page: number,
  begins: string,
  to: (now: string) => string,
) {
  const document = opened(bytes);
  const lines = new PdfLines(mupdf, document, () => own);
  const line = lines.linesOn(page).lines.find(({ text }) => text.startsWith(begins));
  if (line === undefined) throw new Error(`${what} has no line "${begins}"`);
  const change = { page, line: line.line, text: to(line.text) };
  const answer = lines.tryLine(change);
  if (answer.outcome !== 'fits' || answer.ours === undefined)
    throw new Error(`${what}: ${answer.outcome}, not in ours`);
  const copy = opened(bytes);
  lines.change(copy, [{ ...change, inOurs: answer.ours.fonts }]);
  const after = copy.saveToBuffer('garbage').asUint8Array().slice();
  const [x0, y0, x1, y1] = document.loadPage(page).getBounds();
  const place = [line.box.x * (x1 - x0), line.box.y * (y1 - y0)] as const;
  const number = String(rows.length + 1);
  for (const [name, file] of [
    ['before', bytes],
    ['after', after],
  ] as const)
    writeFileSync(path.join(out ?? '', `${number}-${name}.png`), pictureOf(file, page, place));
  const words = `${escaped(line.text)} &rarr; <b>${escaped(change.text)}</b>`;
  rows.push(`<tr><td>${number}. ${what}<br />${words}<br />Missing: ${answer.ours.letters.join(' ')}</td>
<td><img src="${number}-before.png" /></td><td><img src="${number}-after.png" /></td></tr>`);
}

for (const [name, usual, bold, file, begins] of made)
  inFonts([`${WINDOWS}/${usual}.ttf`, `${WINDOWS}/${bold}.ttf`], () => {
    const one = officeTexts.find((text) => text.name === file);
    const [, to] = one?.changes.findLast(([from]) => from === begins) ?? [];
    if (one === undefined || to === undefined)
      throw new Error(`${file} has no change of "${begins}"`);
    add(`${file} in ${name}`, one.make('word'), 0, begins, () => to);
  });
for (const [name, begins, from, to] of real) {
  const file = listed().find((one) => one.name.startsWith(name));
  if (file === undefined) throw new Error(`There is no ${name}`);
  const bytes = bytesOfFile(file);
  const document = opened(bytes);
  const lines = new PdfLines(mupdf, document);
  const page = Array.from({ length: Math.min(8, document.countPages()) }, (_, at) => at).find(
    (at) => lines.linesOn(at).lines.some(({ text }) => text.startsWith(begins)),
  );
  if (page === undefined) throw new Error(`${name} has no line "${begins}"`);
  add(`${file.name}, page ${String(page + 1)}`, bytes, page, begins, (now) =>
    now.replace(from, to),
  );
}

const pictures =
  near === undefined ? [] : readdirSync(near).filter((name) => name.endsWith('.png'));
for (const name of pictures) copyFileSync(path.join(near ?? '', name), path.join(out, name));
writeFileSync(
  path.join(out, 'index.html'),
  `<!doctype html><meta charset="utf-8" /><title>Lines in a font of ours</title>
<style>body{font:16px/1.5 sans-serif;margin:2rem;background:#eee;color:#111}td{vertical-align:top;padding:.5rem;background:#fff}td:first-child{width:18rem}td img{width:30rem;border:1px solid #999}.near{width:60rem;display:block;margin-block:1rem}</style>
<h1>Ten lines whose own font lacked a letter</h1>
<p>Left the file as it was, right as it is saved. The whole line is in another font: can you see it?</p>
<table><tr><th>What was changed</th><th>Before</th><th>After</th></tr>
${rows.join('\n')}</table>
<h1>Where the limit lies</h1>
<p>Above each time the font of the file, below it the nearest of ours. “near” is offered, “FAR” is refused.</p>
${pictures.map((name) => `<img class="near" src="${name}" />`).join('\n')}
`,
);
console.log(`${String(rows.length)} lines, in ${out}`);
