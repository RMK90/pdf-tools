import * as mupdf from 'mupdf';
import {
  harderCases,
  HIDDEN,
  hiddenCases,
  innocentCases,
  SHOWN,
} from '../../../fixtures/hidden.ts';
import { clean } from './clean.ts';
import { find } from './find.ts';
import { secondLook } from './reader.ts';

/**
 * The evidence of docs/studies/hidden-data.md. Needs pdftotext of Xpdf.
 *
 *   node scripts/spikes/hidden-data/evidence.ts
 */
const open = (file: Uint8Array) => {
  const document = mupdf.Document.openDocument(file.slice(), 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  return document;
};
const picture = (file: Uint8Array) => {
  const page = open(file).loadPage(0);
  return Buffer.from(
    page.toPixmap(mupdf.Matrix.scale(2, 2), mupdf.ColorSpace.DeviceRGB, false).getPixels().slice(),
  );
};

function row(name: string, file: Uint8Array): void {
  const before = secondLook(file, HIDDEN);
  const found = find(open(file)).map(
    ({ kind, certainty, detail }) => `${kind} (${certainty}: ${detail})`,
  );
  const cleaned = clean(open(file), { links: true, answers: true });
  const after = secondLook(cleaned, HIDDEN);
  const again = find(open(cleaned)).map(({ kind }) => kind);
  console.log(
    [
      name,
      `  found: ${found.join('; ') || 'nothing'}`,
      `  second reader before: ${before.places.join(', ') || 'NOT THERE'} | ${before.keys.join(' ')}`,
      `  second reader after:  ${after.places.join(', ') || 'gone'} | ${after.keys.join(' ')}`,
      `  text before: ${before.text} | after: ${after.text}${after.text.includes(SHOWN) ? '' : '  LOST THE LINE'}`,
      `  found again: ${again.join(', ') || 'nothing'}; looks ${picture(file).equals(picture(cleaned)) ? 'the same' : 'DIFFERENT'}`,
    ].join('\n'),
  );
}

for (const { name, make } of hiddenCases) {
  row(name, make());
  row(`${name}, packed`, make(true));
}
console.log('\n== harder');
for (const { name, make } of harderCases) row(name, make());
console.log('\n== nothing hidden');
for (const { name, make } of innocentCases) row(name, make());
