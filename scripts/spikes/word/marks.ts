import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { strFromU8, unzipSync } from 'fflate';
import { spikeFiles } from './files.ts';

/**
 * Counts the marks for direction, lists and headings in every .docx that was written.
 * Usage: node scripts/spikes/word/marks.ts
 */
const marks = [
  'w:p>',
  'w:bidi/',
  'w:rtl/',
  'w:bidiVisual/',
  'w:numPr>',
  'w:pStyle ',
  'w:tbl>',
  'w:br/',
];
console.log(['folder/file', 'bytes', 'shapes instead of letters', ...marks].join(' | '));
for (const folder of ['ours-tags', 'mupdf', 'mupdf-analyse'])
  for (const name of readdirSync(path.join(spikeFiles, 'out', folder))) {
    if (!name.endsWith('.docx')) continue;
    const bytes = readFileSync(path.join(spikeFiles, 'out', folder, name));
    const xml = strFromU8(unzipSync(bytes)['word/document.xml'] ?? new Uint8Array());
    // MuPDF writes every letter outside of ASCII as a number.
    const text = xml.replace(/&#x([\da-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(parseInt(code, 16)),
    );
    const shapes = text.match(/[\uFB50-\uFDFF\uFE70-\uFEFC]/g)?.length ?? 0;
    const counts = marks.map((mark) => {
      const open = mark.replace(/[>/ ]$/, '');
      return xml.match(new RegExp(`<${open}[ />]`, 'g'))?.length ?? 0;
    });
    console.log([`${folder}/${name}`, bytes.length, shapes, ...counts].join(' | '));
  }
