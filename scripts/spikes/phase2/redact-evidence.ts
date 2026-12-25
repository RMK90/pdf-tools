import * as mupdf from 'mupdf';
import { geometryPdf } from '../../../fixtures/geometry.ts';
import { random } from '../../../fixtures/compress.ts';
import { documents } from '../../competitor/documents.ts';
import { drawDocument } from '../../competitor/draw.ts';
import { openPdf } from './open.ts';
import { lettersOf, redact, SAVE } from './redact.ts';
import { AREA, secretPdf, whereIsIt } from './secrets.ts';

const saved = (document: mupdf.PDFDocument) =>
  new Uint8Array(document.saveToBuffer(SAVE).asUint8Array().slice());

const file = secretPdf();
console.log(`Before: ${String(whereIsIt(file).length)} places\n  ${whereIsIt(file).join('\n  ')}`);

const engineOnly = openPdf(file.slice());
const marked = engineOnly.loadPage(0);
marked.createAnnotation('Redact').setRect(AREA);
marked.applyRedactions(true, 2, 2, 0);
console.log(`\nEngine alone:\n  ${whereIsIt(saved(engineOnly)).join('\n  ')}`);

const ours = openPdf(file.slice());
console.log('\nRemoved letters:', JSON.stringify(redact(ours, [{ page: 0, rect: AREA }]).removed));
const result = saved(ours);
console.log(`Prototype:\n  ${whereIsIt(result).join('\n  ')}`);
console.log(
  'versions',
  openPdf(file.slice()).countVersions(),
  '->',
  openPdf(result).countVersions(),
);
console.log(openPdf(result).loadPage(0).toStructuredText('').asText());
const only = openPdf(file.slice());
only.deletePage(1);
redact(only, [{ page: 0, rect: AREA }]);
console.log('With the picture on the marked page only:', whereIsIt(saved(only)));

// Areas at random places, through words, letters, pictures and turned pages.
const samples = [
  ...documents.map((document) => [document.id, drawDocument(document)] as const),
  ['geometry', geometryPdf()] as const,
];
// "--part=1/4" takes every fourth document, so that the parts can run side by side.
const [part = 1, of = 1] = (process.argv[2]?.split('=')[1] ?? '1/1').split('/').map(Number);
let [areas, leftLetters, leftPixels, neighbours, engineLeft, withText] = [0, 0, 0, 0, 0, 0];
const next = random(Number(process.argv[3] ?? 7 + part));
for (const [name, bytes] of samples.filter((_, index) => index % of === part - 1)) {
  const pages = openPdf(bytes.slice()).countPages();
  for (let run = 0; run < 12; run++) {
    const page = run % pages;
    const probe = openPdf(bytes.slice()).loadPage(page);
    const letters = lettersOf(probe);
    const [x0, y0, x1, y1] = probe.getBounds();
    const near = letters[Math.floor(next() * letters.length)]?.box ?? [
      x0 + (x1 - x0) / 3,
      y0 + (y1 - y0) / 3,
      0,
      0,
    ];
    // Starts inside a letter where there is one.
    const left = near[0] + next() * 6;
    const top = near[1] + next() * 6;
    const rect: mupdf.Rect = [
      left,
      top,
      Math.min(x1, left + 15 + next() * 120),
      Math.min(y1, top + 4 + next() * 30),
    ];
    const inside = (box: mupdf.Rect) =>
      Math.min(box[2], rect[2]) - Math.max(box[0], rect[0]) > 0.05 &&
      Math.min(box[3], rect[3]) - Math.max(box[1], rect[1]) > 0.05;
    const hit = letters.filter(({ box, text }) => inside(box) && text.trim() !== '');
    areas++;
    if (hit.length > 0) withText++;

    const plain = openPdf(bytes.slice());
    const plainPage = plain.loadPage(page);
    plainPage.createAnnotation('Redact').setRect(rect);
    plainPage.applyRedactions(true, 2, 2, 0);
    if (
      lettersOf(openPdf(saved(plain)).loadPage(page)).some(
        ({ box, text }) => inside(box) && text.trim() !== '',
      )
    )
      engineLeft++;

    const own = openPdf(bytes.slice());
    redact(own, [{ page, rect }]);
    const after = openPdf(saved(own)).loadPage(page);
    const rest = lettersOf(after).filter(({ text }) => text.trim() !== '');
    const still = rest.filter(({ box }) => inside(box));
    if (still.length > 0) {
      leftLetters++;
      console.log(
        name,
        page,
        'still there:',
        JSON.stringify(still.map(({ text }) => text).join('')),
        rect.map(Math.round),
      );
    }
    const more = letters.filter(({ text }) => text.trim() !== '').length - rest.length - hit.length;
    neighbours += Math.max(0, more);
    if (more > 3)
      console.log(name, page, 'removed too much:', more, 'hit', hit.length, rect.map(Math.round));
    // Inside the area the page has to be black, whatever was there.
    const pixmap = after.toPixmap(mupdf.Matrix.scale(2, 2), mupdf.ColorSpace.DeviceGray, false);
    const [ox, oy] = [pixmap.getX(), pixmap.getY()];
    const pixels = pixmap.getPixels();
    let light = 0;
    for (let y = Math.ceil(rect[1] * 2) + 1; y < Math.floor(rect[3] * 2) - 1; y++)
      for (let x = Math.ceil(rect[0] * 2) + 1; x < Math.floor(rect[2] * 2) - 1; x++)
        if ((pixels[(y - oy) * pixmap.getStride() + x - ox] ?? 0) > 8) light++;
    if (light > 0) {
      leftPixels++;
      console.log(name, page, 'not black:', light, rect.map(Math.round));
    }
  }
}
console.log({ areas, withText, engineLeft, leftLetters, leftPixels, neighbours });
