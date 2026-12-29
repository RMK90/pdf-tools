import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { fixtures } from '../../../fixtures/index.ts';
import { wordsOf } from '../../../packages/pdf-core/src/text/words.ts';
import type { StampContent, StampPlace } from '../../../packages/pdf-core/src/stamp/index.ts';
import { bytesSource, createMupdfEngine, fontFiles } from '../../../packages/pdf-core/src/node.ts';

/**
 * What other programs read in the Arabic that our own tools write (S38). Makes a file with each tool and
 * counts the words that PDFium, pdf.js, Xpdf and "pdf-to-text" give back, see docs/tools/stamps.md.
 *
 *   npm install --ignore-scripts        in this folder, for pdf.js
 *   PDFIUM=<python with pypdfium2> node scripts/spikes/own-files/read.ts <folder for the files>
 */
const [folder = ''] = process.argv.slice(2);
if (folder === '') throw new Error('Name a folder for the files');
mkdirSync(folder, { recursive: true });

const pairs = [
  'لا يمكن إلغاء الطلب الآن',
  'الأحد والإجازة والآلات',
  'فلا ولأجل وللإبلاغ وللآباء',
  'للأعضاء ١٢٣ من ٤٥٦',
];
const mixed = ['فاتورة الأستاذ Karim Haddad رقم 12345', 'بتاريخ 29/12/2026 الإجمالي 1,250.75 ريال'];
const vowels = ['الأَبَد لِلإِنسان'];
const lines = [...pairs, ...mixed, ...vowels];

const engine = createMupdfEngine();
engine.useFonts({
  arabic: bytesSource(readFileSync(fontFiles.arabic)),
  latin: bytesSource(readFileSync(fontFiles.latin)),
  arabicBold: bytesSource(readFileSync(fontFiles.arabicBold)),
  latinBold: bytesSource(readFileSync(fontFiles.latinBold)),
});
const open = (name: string) =>
  engine.open(bytesSource(fixtures.find((one) => one.name === name)?.make() ?? new Uint8Array()));

/** As the tool of this name gives it to the engine (apps/tool-frame/src/stamp-plan.ts, stamping.ts). */
const written = (
  text: string,
  size: number,
  change: Partial<Extract<StampContent, { type: 'text' }>> = {},
): StampContent => ({
  type: 'text',
  text,
  size,
  color: [0, 0, 0],
  direction: 'rtl',
  align: 'start',
  bold: false,
  ...change,
});

type Stamps = readonly [contents: readonly StampContent[], places: readonly StampPlace[]];
const below = (contents: readonly StampContent[], change: Partial<StampPlace> = {}): Stamps => [
  contents,
  contents.map((_, content) => ({ content, page: 0, at: [30, 200 + content * 40], ...change })),
];
const placed = { direction: 'auto', maxWidth: 400 } as const;

const stamped: Record<string, Stamps> = {
  'add-text': below(
    lines.map((text) => written(text, 14, placed)),
    { isContent: true },
  ),
  'add-text, bold': below(
    lines.map((text) => written(text, 14, { ...placed, bold: true })),
    { isContent: true },
  ),
  sign: below([written('علاء الأحمد', 24, placed), written('29/12/2026 الآن', 12, placed)], {
    isContent: true,
  }),
  'header-footer': below(
    ['تقرير الإدارة', 'الثلاثاء، 29 ديسمبر 2026', 'صفحة 1 لا غير'].map((text) => written(text, 10)),
  ),
  'page-numbers': below([written('صفحة 1 من 3', 10), written('الأولى 1 / 3', 10)]),
  watermark: below([written('للاطلاع لا للنسخ الآن', 48)], {
    at: [297, 420],
    anchor: [0.5, 0.5],
    rotation: -45,
    opacity: 0.3,
  }),
};

const files = new Map<string, { readonly bytes: Uint8Array; readonly wanted: string }>();
async function keep(name: string, id: number, wanted: string) {
  const bytes = new Uint8Array(await engine.save(id).arrayBuffer());
  const file = path.join(folder, `${name.replaceAll(/\W+/g, '-')}.pdf`);
  writeFileSync(file, bytes);
  files.set(file, { bytes, wanted });
}
for (const [name, [contents, places]] of Object.entries(stamped)) {
  const wanted = contents.map((one) => (one.type === 'text' ? one.text : '')).join('\n');
  await keep(name, engine.stamp(open('form-pages'), contents, places), wanted);
}
for (const flatten of [false, true]) {
  const form = open('forms');
  const { fields } = engine.formFields(form);
  const texts = fields.filter(({ type }) => type === 'text');
  const values = texts.map(({ key }, at) => [key, lines[at] ?? ''] as const);
  const filled = engine.fillForm(form, Object.fromEntries(values), { flatten });
  await keep(
    flatten ? 'fill-form, flat' : 'fill-form',
    filled,
    values.map(([, v]) => v).join('\n'),
  );
}

interface PdfJs {
  readonly getDocument: (from: object) => {
    readonly promise: Promise<{
      readonly numPages: number;
      readonly getPage: (page: number) => Promise<{
        readonly getTextContent: () => Promise<{
          readonly items: readonly { readonly str?: string; readonly hasEOL?: boolean }[];
        }>;
      }>;
    }>;
  };
}
// Named in a variable, since only who installed this folder has it.
const at = new URL('node_modules/pdfjs-dist/legacy/build/pdf.mjs', import.meta.url).href;
const { getDocument } = (await import(at)) as PdfJs;
async function pdfJs(bytes: Uint8Array): Promise<string> {
  const document = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  let text = '';
  for (let page = 1; page <= document.numPages; page++) {
    const { items } = await (await document.getPage(page)).getTextContent();
    text += items.map(({ str = '', hasEOL }) => str + (hasEOL === true ? '\n' : '')).join('');
    text += '\n';
  }
  return text;
}

function ours(bytes: Uint8Array): string {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  const pages = wordsOf(document, () => undefined);
  return pages
    .flat()
    .map(({ text, startsLine }) => (startsLine ? '\n' : ' ') + text)
    .join('');
}
const engineOwn = (bytes: Uint8Array) => {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  return Array.from({ length: document.countPages() }, (_, page) =>
    document.loadPage(page).toStructuredText('').asText(),
  ).join('\n');
};
const run = (command: string, args: readonly string[]) => {
  const { stdout, error } = spawnSync(command, args, { encoding: 'utf8' });
  if (error !== undefined) throw error;
  return stdout;
};
const xpdf = (file: string) => run('pdftotext', ['-enc', 'UTF-8', file, '-']);
const pdfium = JSON.parse(
  run(process.env.PDFIUM ?? 'python', [
    path.join(import.meta.dirname, 'pdfium.py'),
    ...files.keys(),
  ]),
) as Record<string, string>;

/** Shapes become letters, and signs for the direction and for stretching go. */
const plain = (text: string) =>
  text.normalize('NFKC').replace(/[\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '');
const wordsIn = (text: string) => plain(text).split(/\s+/).filter(Boolean);

for (const [file, { bytes, wanted }] of files) {
  const readers = {
    PDFium: pdfium[file] ?? '',
    'pdf.js': await pdfJs(bytes),
    Xpdf: xpdf(file),
    'pdf-to-text': ours(bytes),
    MuPDF: engineOwn(bytes),
  };
  for (const [reader, text] of Object.entries(readers)) {
    const left = wordsIn(text);
    const words = wordsIn(wanted);
    const missed = words.filter((word) => {
      const found = left.indexOf(word);
      if (found >= 0) left.splice(found, 1);
      return found < 0;
    });
    const held = plain(text)
      .split(/\r?\n/)
      .map((line) => line.trim());
    const whole = wanted.split('\n').filter((line) => held.includes(plain(line)));
    console.log(
      [
        path.basename(file, '.pdf'),
        reader,
        `${String(words.length - missed.length)} of ${String(words.length)} words`,
        `${String(whole.length)} of ${String(wanted.split('\n').length)} lines`,
        missed.join(' '),
      ].join(' | '),
    );
    if (process.env.SHOW !== undefined) console.log(text);
  }
}
