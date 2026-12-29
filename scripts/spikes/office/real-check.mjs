import { strFromU8, unzipSync } from 'fflate';
import * as mupdf from 'mupdf';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { wordsOf } from '../../../packages/pdf-core/src/text/words.ts';
import { files } from './paths.mjs';

/**
 * The public files of real.mjs: has the PDF as many pages as Word counted, and are the words there?
 * Usage: node scripts/spikes/office/real-check.mjs <folder of "out"> ...   (LIST=1 prints each file)
 */
const list = JSON.parse(readFileSync(path.join(files, 'real', 'list.json'), 'utf8'));
const words = (text) =>
  text
    .normalize('NFKC')
    .replace(/[\u0640\u00ad\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\u064b-\u0652\u0670]/g, '')
    .match(/[\p{L}\p{N}]+/gu) ?? [];
/** The text of the body alone: without deleted text, codes of fields and the second copy of a shape. */
function source(name) {
  const { 'word/document.xml': bytes } = unzipSync(readFileSync(path.join(files, 'real', name)));
  return strFromU8(bytes)
    .replace(/<mc:Fallback>.*?<\/mc:Fallback>/gs, '')
    .replace(/<\/w:p>|<w:br\/>|<w:tab\/>|<w:cr\/>/g, '<w:t>\n</w:t>')
    .matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)
    .reduce((all, [, text]) => all + text, '')
    .replace(/&(lt|gt|amp|quot|apos);/g, ' ');
}
for (const folder of process.argv.slice(2)) {
  for (const language of ['ar', 'en']) {
    const rows = [];
    for (const { name, pages } of list.filter((each) => each.name.startsWith(language))) {
      const file = path.join(files, 'out', folder, `${name}.pdf`);
      if (!existsSync(file)) {
        rows.push({ name, pages, got: 0, found: 0, of: 1 });
        continue;
      }
      const document = mupdf.Document.openDocument(readFileSync(file), 'application/pdf');
      const have = new Map();
      for (const page of wordsOf(document, () => undefined)) {
        for (const word of words(page.map(({ text }) => text).join(' ')))
          have.set(word, (have.get(word) ?? 0) + 1);
      }
      const wanted = words(source(name));
      const found = wanted.filter((word) => {
        const count = have.get(word) ?? 0;
        have.set(word, count - 1);
        return count > 0;
      }).length;
      rows.push({ name, pages, got: document.countPages(), found, of: wanted.length });
    }
    if (process.env.LIST) {
      for (const { name, pages, got, found, of } of rows) {
        console.log(
          `  ${name}: Word ${pages}, here ${got}, words ${((found / of) * 100).toFixed(1)}%`,
        );
      }
    }
    const off = (most) =>
      rows.filter(({ got, pages }) => got > 0 && Math.abs(got - pages) <= most).length;
    const shares = rows.map(({ found, of }) => (found / of) * 100).sort((a, b) => a - b);
    console.log(
      `${folder}, ${language}: ${rows.filter(({ got }) => got > 0).length} of ${rows.length} converted; pages as Word ${off(0)}, at most one off ${off(1)}; words found: middle file ${shares[Math.floor(shares.length / 2)].toFixed(1)}%, worst ${shares[0].toFixed(1)}%`,
    );
  }
}
