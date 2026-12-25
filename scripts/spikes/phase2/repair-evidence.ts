import * as mupdf from 'mupdf';
import { damage, damageKinds } from '../../../fixtures/damaged.ts';
import { typedPdf } from '../../../fixtures/everyday.ts';
import { generatePdf, collect } from '../../../fixtures/pdf.ts';
import { structurePdf } from '../../../fixtures/structure.ts';
import { repair } from './repair.ts';

const latin = (bytes: Uint8Array) => Buffer.from(bytes).toString('latin1');
const bytes = (text: string) => new Uint8Array(Buffer.from(text, 'latin1'));
const read = (file: Uint8Array) => {
  const document = mupdf.Document.openDocument(file, 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  return document;
};
const PAGES = 10;
const old = latin(collect(generatePdf({ kind: 'mixed', pages: PAGES, bytes: 400_000 })));
// As programs of today write files: objects packed together, with a packed table.
const modern = latin(
  read(typedPdf(PAGES)).saveToBuffer('compress,objstms=yes,garbage').asUint8Array().slice(),
);
const structure = latin(structurePdf());

const cut = (file: string, share: number) => file.slice(0, Math.floor(file.length * share));
const zero = (file: string, from: number, length: number) => {
  const at = Math.floor(file.length * from);
  return file.slice(0, at) + '\0'.repeat(length) + file.slice(at + length);
};
const cases: [string, string, number][] = [
  ...damageKinds.map((kind): [string, string, number] => [
    `fixture: ${kind}`,
    latin(damage(kind)),
    3,
  ]),
  ['classic file, stream lengths 0', old.replaceAll(/\/Length \d+/g, '/Length 0'), PAGES],
  [
    'classic file, stream lengths too large',
    old.replaceAll(/\/Length \d+/g, '/Length 99999999'),
    PAGES,
  ],
  [
    'classic file, stream lengths too small',
    old.replaceAll(
      /\/Length (\d+)/g,
      (_, n: string) => `/Length ${String(Math.floor(Number(n) / 2))}`,
    ),
    PAGES,
  ],
  ['classic file, no stream lengths', old.replaceAll(/\/Length \d+/g, ''), PAGES],
  ['classic file, line ends changed (text mode)', old.replaceAll('\n', '\r\n'), PAGES],
  ...[0.9, 0.5].flatMap((share): [string, string, number][] => [
    [`classic file, first ${String(share * 100)}%`, cut(old, share), PAGES],
    [`modern file, first ${String(share * 100)}%`, cut(modern, share), PAGES],
  ]),
  [
    'modern file, only the packed table lost',
    modern.slice(0, modern.lastIndexOf('startxref') - 40),
    PAGES,
  ],
  ['modern file, startxref wrong', modern.replace(/startxref\s+\d+/, 'startxref\n12'), PAGES],
  ['classic file, 4 KB zeroed in the middle', zero(old, 0.5, 4096), PAGES],
  ['modern file, 4 KB zeroed in the middle', zero(modern, 0.5, 4096), PAGES],
  ['classic file, first 1 KB zeroed', zero(old, 0, 1024), PAGES],
  [
    'classic file, page list lost',
    old.replace(/\/Type \/Pages \/Count \d+ \/Kids \[[^\]]*\]/, (all) => ' '.repeat(all.length)),
    PAGES,
  ],
  [
    'classic file, catalogue lost',
    old.replace('/Type /Catalog /Pages 2 0 R', (all) => ' '.repeat(all.length)),
    PAGES,
  ],
  [
    'file with bookmarks, broken table',
    structure.replaceAll(/\d{10}(?= 00000 n)/g, '0000000007'),
    4,
  ],
  ['file with bookmarks, half', cut(structure, 0.5), 4],
];

/** Pages with their text, and pages that draw without the engine complaining of what is missing. */
function look(document: mupdf.PDFDocument) {
  let text = 0;
  let drawn = 0;
  for (let at = 0; at < document.countPages(); at++) {
    try {
      const page = document.loadPage(at);
      if (page.toStructuredText('').asText().trim().length > 10) text++;
      const picture = page.toPixmap(
        mupdf.Matrix.scale(0.3, 0.3),
        mupdf.ColorSpace.DeviceGray,
        false,
      );
      if (picture.getPixels().some((value) => value < 200)) drawn++;
    } catch {
      // Counted as lost.
    }
  }
  return { pages: document.countPages(), text, drawn };
}
console.log(
  '| Damage | Opens | Pages back | with text | with a picture | Saved file is sound | Seen as damaged |\n| --- | --- | --- | --- | --- | --- | --- |',
);
for (const engineAlone of [true, false])
  for (const [name, file, pages] of cases) {
    if (name === cases[0]?.[0])
      console.log(engineAlone ? '| **Engine alone** |' : '| **With our rescue** |');
    let row: string[];
    try {
      const opened = engineAlone ? undefined : repair(bytes(file));
      const document = opened?.document ?? read(bytes(file));
      const found = look(document);
      const damaged = opened?.wasDamaged ?? document.wasRepaired();
      const saved = document.saveToBuffer('garbage=deduplicate,compress').asUint8Array().slice();
      const again = read(saved);
      const after = look(again);
      const isSound = !again.wasRepaired() && JSON.stringify(after) === JSON.stringify(found);
      row = [
        found.pages === 0 ? 'yes, empty' : 'yes',
        `${String(found.pages)} of ${String(pages)}`,
        String(found.text),
        String(found.drawn),
        isSound ? 'yes' : 'no',
        damaged ? 'yes' : 'no',
      ];
    } catch (error) {
      row = ['no', '0', '0', '0', '-', String(error).slice(0, 60)];
    }
    console.log(`| ${[name, ...row].join(' | ')} |`);
  }
