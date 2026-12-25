import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { phonePhotosPdf, scannedColourPdf } from '../../../fixtures/everyday.ts';
import { documents } from '../../competitor/documents.ts';
import { drawDocument } from '../../competitor/draw.ts';
import { openPdf } from './open.ts';
import { redact, SAVE } from './redact.ts';
import { AREA, SECRET, secretPdf } from './secrets.ts';

const folder = process.argv[2] ?? '.';
const save = (document: mupdf.PDFDocument) => document.saveToBuffer(SAVE).asUint8Array().slice();
const outside = (file: Uint8Array, name: string) => {
  const at = path.join(folder, name);
  writeFileSync(at, file);
  return execFileSync('pdftotext', ['-enc', 'UTF-8', at, '-'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
};

// 1. A reader that shares no code with the engine.
const count = (text: string) => text.split(SECRET).length - 1;
const marked = openPdf(secretPdf());
redact(marked, [{ page: 0, rect: AREA }]);
console.log(
  'pdftotext finds the secret',
  count(outside(secretPdf(), 'before.pdf')),
  'times before,',
  count(outside(save(marked), 'after.pdf')),
  'after',
);

// 2. Pictures: what a small area does to the size and to the rest of the picture.
for (const [name, file] of [
  ['photographs', phonePhotosPdf(2)],
  ['colour scan', scannedColourPdf(2)],
] as const) {
  const document = openPdf(file);
  const before = document
    .loadPage(0)
    .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, false)
    .getPixels()
    .slice();
  const start = performance.now();
  redact(document, [{ page: 0, rect: [100, 300, 220, 330] }]);
  const saved = save(document);
  const time = performance.now() - start;
  const again = openPdf(saved);
  const after = again
    .loadPage(0)
    .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, false)
    .getPixels();
  let changed = 0;
  for (let at = 0; at < after.length; at++) {
    const [x, y] = [at % 595, Math.floor(at / 595)];
    if (
      (x < 98 || x > 222 || y < 298 || y > 332) &&
      Math.abs((after[at] ?? 0) - (before[at] ?? 0)) > 6
    )
      changed++;
  }
  const kinds: string[] = [];
  for (let at = 1; at < again.countObjects(); at++) {
    const object = again.newIndirect(at);
    if (object.isStream() && object.get('Subtype').toString() === '/Image')
      kinds.push(
        `${object.get('Filter').toString()} ${(object.readRawStream().getLength() / 1e6).toFixed(1)} MB`,
      );
  }
  console.log(
    name,
    (file.length / 1e6).toFixed(1),
    'MB ->',
    (saved.length / 1e6).toFixed(1),
    'MB;',
    time.toFixed(0),
    'ms; pixels changed outside:',
    changed,
    ';',
    kinds.join(', '),
  );
}

// Are the pixels of the picture itself the same, apart from the area?
const scan = openPdf(scannedColourPdf(1));
const pixelsOf = (document: mupdf.PDFDocument) => {
  const picture = document.findPage(0).get('Resources', 'XObject');
  let pixmap: mupdf.Pixmap | undefined;
  picture.forEach((value) => {
    pixmap = document.loadImage(value).toPixmap();
  });
  if (pixmap === undefined) throw new Error('No picture');
  return pixmap;
};
const first = pixelsOf(scan);
const [width, original] = [first.getWidth(), first.getPixels().slice()];
redact(scan, [{ page: 0, rect: [100, 300, 220, 330] }]);
const second = pixelsOf(openPdf(save(scan)));
const now = second.getPixels();
const channels = original.length / (width * first.getHeight());
const changedAt = { x: [] as number[], y: [] as number[] };
for (let at = 0; at < original.length; at++) {
  if (original[at] === now[at]) continue;
  changedAt.x.push(Math.floor(at / channels) % width);
  changedAt.y.push(Math.floor(at / channels / width));
}
const range = (values: readonly number[]) =>
  `${String(values.reduce((a, b) => Math.min(a, b)))} to ${String(values.reduce((a, b) => Math.max(a, b)))}`;
console.log(
  'In the picture itself, pixels changed only in x',
  range(changedAt.x),
  'y',
  range(changedAt.y),
  'of',
  width,
  'x',
  first.getHeight(),
);

const [, invoice] = documents;
if (invoice === undefined) throw new Error('No document');
// 3. The fonts still know letters that were only in the area.
const letters = (subset: boolean) => {
  const document = openPdf(drawDocument(invoice));
  redact(document, [{ page: 0, rect: [0, 100, 595, 842] }]);
  if (subset) document.subsetFonts();
  const saved = openPdf(save(document));
  const named = new Set<string>();
  for (let at = 1; at < saved.countObjects(); at++) {
    const object = saved.newIndirect(at);
    const map = object.isDictionary() ? object.get('ToUnicode') : undefined;
    if (map?.isStream() === true)
      for (const [, code = ''] of map
        .readStream()
        .asString()
        .matchAll(/^<[0-9a-f]+>\s*<([0-9a-f]+)>/gim))
        named.add(code);
  }
  const left = new Set(saved.loadPage(0).toStructuredText('').asText().replace(/\s/g, ''));
  return `${String(left.size)} letters on the page, ${String(named.size)} named by its fonts`;
};
console.log('Most of the page redacted:', letters(false), '; with subsetFonts:', letters(true));
