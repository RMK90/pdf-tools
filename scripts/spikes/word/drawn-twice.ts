import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { drawnOnce } from '../../../packages/pdf-core/src/blocks/drawn-twice.ts';
import { lettersOf } from '../../../packages/pdf-core/src/text/letters.ts';
import { publicFiles } from './files.ts';

/**
 * Which letters of the public files the reader takes for the second drawing of a text, by page, to read and to
 * judge. In about a minute: node scripts/spikes/word/drawn-twice.ts [part of a name]
 */
const [name = ''] = process.argv.slice(2);
let [pages, letters] = [0, 0];
for (const folder of [publicFiles, path.join(publicFiles, 'arabic-tables')])
  for (const file of readdirSync(folder).filter(
    (own) => own.endsWith('.pdf') && own.includes(name),
  )) {
    const document = mupdf.Document.openDocument(
      readFileSync(path.join(folder, file)),
      'application/pdf',
    );
    for (let at = 0; at < document.countPages(); at++) {
      const page = document.loadPage(at);
      const all = lettersOf(page).map((letter, number) => ({ ...letter, number }));
      page.destroy();
      const kept = new Set(drawnOnce(all).map(({ number }) => number));
      const gone = all.filter(({ number }) => !kept.has(number));
      if (gone.length === 0) continue;
      pages++;
      letters += gone.length;
      const text = gone.map(({ text: own }) => own).join('');
      console.log(
        file.slice(0, 50),
        at + 1,
        `${String(gone.length)} of ${String(all.length)}`,
        text.slice(0, 120),
      );
    }
    document.destroy();
  }
console.log(`${String(letters)} letters on ${String(pages)} pages`);
