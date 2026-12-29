import { writeFile } from 'node:fs/promises';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { writeDocx } from '../../../packages/pdf-core/src/docx/index.ts';
import { documentOf, makerOf, pageOf } from '../../../packages/pdf-core/src/docx/made.ts';

/**
 * One Word file that asks Word a question (S39): which of four lists shows ١ ٢ ٣? The format of ISO 29500
 * has no name for these digits, and Word is not on the computer where this was written.
 * Usage: node scripts/spikes/word/numbers-in-word.ts <file.docx>
 */
const [file] = process.argv.slice(2);
if (file === undefined) throw new Error('see the usage above');
const { says, title, list, section } = makerOf('rtl');
const items = (style: 'arabic-indic' | 'abjad' | 'alifbata', ...labels: string[]) =>
  list(...labels.map((label, at) => [label, 'بند من القائمة', style, at + 1] as const));
const eastern = () => items('arabic-indic', '١.', '٢.', '٣.');
/** A sentence between, of another list, so that each begins again. */
const lists = [
  title(2, 'A: decimal, as our tool writes it'),
  eastern(),
  title(2, 'B: custom, "١, ٢, ٣, ..."'),
  eastern(),
  title(2, 'C: hindiNumbers'),
  eastern(),
  title(2, 'D: abjad, expected أ ب ج د ه و'),
  items('abjad', 'أ.', 'ب.', 'ج.', 'د.', 'ه.', 'و.'),
  title(2, 'E: alphabet, expected أ ب ت ث'),
  items('alifbata', 'أ.', 'ب.', 'ت.', 'ث.'),
  title(2, 'F: number, date and range in a text'),
  says('في 15/06/2026 نحو 1,250.75 من ٢٠٢٤ ثم 12.5% و2024-2025 و', { text: 'COVID-19' }, '.'),
];
const parts = unzipSync(writeDocx(documentOf([pageOf(0, [section(1, ...lists)])])));
let numbering = strFromU8(parts['word/numbering.xml'] ?? new Uint8Array());
const first = '<w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/>';
for (const [id, format] of [
  [1, 'w:val="custom" w:format="١, ٢, ٣, ..."'],
  [2, 'w:val="hindiNumbers"'],
] as const) {
  const from = numbering.indexOf(`<w:abstractNum w:abstractNumId="${String(id)}"`);
  const at = numbering.indexOf(first, from);
  const own = first.replace('w:val="decimal"', format);
  numbering = numbering.slice(0, at) + own + numbering.slice(at + first.length);
}
parts['word/numbering.xml'] = strToU8(numbering);
await writeFile(file, zipSync(parts, { mtime: new Date(1980, 0, 1) }));
