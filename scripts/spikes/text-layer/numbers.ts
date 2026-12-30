import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PdfBuilder } from '../../../fixtures/builder.ts';
import { laidOut, recognisedAs } from '../../../fixtures/text-layer.ts';
import { bytesSource, createMupdfEngine } from '../../../packages/pdf-core/src/node.ts';
import { ours, pdfiumOf, pdfJs } from './readers.ts';

/**
 * Whether a search finds numbers with their signs in the text layer, in three readers. Each number stands
 * between Arabic words, and at the end of a line. Prints what each reader gives where it is not found.
 *
 *   PDFIUM=<python with pypdfium2> node scripts/spikes/text-layer/numbers.ts <folder for the files>
 *     --slant=<degrees>  as if the page had lain crooked in the scanner
 *     --turn=<90, 180 or 270>  on a page that the file turns
 */
const option = (name: string) =>
  Number(process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3) ?? 0);
const [slant, turn] = [option('slant'), option('turn')];
const [width, height] = turn % 180 === 0 ? [595, 842] : [842, 595];
const folder = process.argv[2];
if (folder === undefined) throw new Error('Name a folder for the files');
mkdirSync(folder, { recursive: true });

const western = [
  ...['12.5%', '7%', '100%', '3,482', '2014', '2014.', '2014،', '15/06/2026', '2026-06-15', '1:30'],
  ...[
    '2021-2030',
    '555-0142',
    '(12.5%)',
    '12.5%.',
    '12.5%،',
    '(2014)',
    '$12.50',
    '1.2.3',
    '-5',
    '+5',
  ],
  ...['5%-7%', '1/2'],
];
const numbers = [
  ...western,
  ...western.map((one) =>
    one
      .replaceAll(/\d/g, (digit) => String.fromCharCode(0x660 + Number(digit)))
      .replaceAll('%', '٪')
      .replaceAll(/(?<=\p{Nd})\.(?=\p{Nd})/gu, '٫')
      .replaceAll(/(?<=\p{Nd}),(?=\p{Nd})/gu, '٬'),
  ),
];
const engine = createMupdfEngine();
const files: { number: string; place: string; file: string; bytes: Uint8Array }[] = [];
for (const [at, number] of numbers.entries())
  for (const [place, line] of [
    ['inside', `بلغت النسبة ${number} في العام`],
    ['at the end', `بلغت النسبة في العام ${number}`],
    ['at the start', `${number} من سكان المدينة`],
    ['alone', number],
  ] as const) {
    const pdf = new PdfBuilder();
    pdf.addPage({ mediaBox: [0, 0, 595, 842], entries: `/Rotate ${String(turn)}` });
    const text = ['فتحت المكتبة أبوابها للزوار', line, 'وكانت أكثرها إقبالا ندوة عن الخط'];
    const page = laidOut(text, { width, height, slant });
    // A number alone runs as the page does.
    const lines = page.lines.map((one) => ({ ...one, direction: 'rtl' as const }));
    const result = engine.addTextLayer(
      engine.open(bytesSource(pdf.build())),
      recognisedAs({ ...page, lines }),
    );
    if (result.outcome !== 'done') throw new Error(`${number}: ${result.outcome}`);
    const bytes = new Uint8Array(await result.file.arrayBuffer());
    const file = path.join(folder, `${String(at)}-${place.replaceAll(' ', '-')}.pdf`);
    writeFileSync(file, bytes);
    files.push({ number, place, file, bytes });
  }
const pdfium = pdfiumOf(files.map(({ file }) => file));
const rows: Record<string, Record<string, string>> = {};
const totals: Record<string, number> = {};
for (const { number, place, file, bytes } of files) {
  const texts = {
    PDFium: (pdfium[file] ?? '').replaceAll('\r', ''),
    'pdf.js': await pdfJs(bytes),
    'pdf-to-text': ours(bytes),
  };
  for (const [reader, text] of Object.entries(texts)) {
    // As a search has it, which knows no signs for the direction.
    const found = text.replaceAll(/[\u200E\u200F\u061C\u202A-\u202E\u2066-\u2069]/g, '');
    const isFound = found.includes(number);
    totals[reader] = (totals[reader] ?? 0) + Number(isFound);
    const words = found
      .split('\n')[1]
      ?.split(' ')
      .filter((word) => /[^\p{L}\p{M}]/u.test(word));
    (rows[number] ??= {})[`${reader}, ${place}`] = isFound ? '+' : (words ?? []).join(' ');
  }
}
for (const [number, row] of Object.entries(rows)) {
  const missing = Object.entries(row).filter(([, said]) => said !== '+');
  console.log(
    Array.from(number).join(' '),
    missing.length === 0
      ? 'found everywhere'
      : missing.map(([where, said]) => `\n    ${where}: ${Array.from(said).join(' ')}`).join(''),
  );
}
console.log(totals, 'of', files.length);
