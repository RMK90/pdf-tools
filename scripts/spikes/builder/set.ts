import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { bytesSource, createMupdfEngine, readText } from '@pdf-tools/pdf-core/node';
import { setAsHtml } from './as-html.ts';
import { setByBlocks } from './by-blocks.ts';
import { ourFonts, pictureOf, writePages } from './pages.ts';
import { samples, wordsOf } from './samples.ts';

/**
 * Letters and invoices set in two ways, with their pages, size and the words that our "pdf-to-text" reads
 * back: node scripts/spikes/builder/set.ts <empty folder>
 */
const folder = process.argv[2];
if (folder === undefined) throw new Error('Name a folder for the files and pictures');
mkdirSync(folder, { recursive: true });

const fonts = ourFonts();
const ways = { html: setAsHtml, blocks: setByBlocks } as const;

/** Vowel marks and the signs around words are left out of the count. */
const bare = (word: string) => word.normalize('NFKC').replace(/[\p{M}\p{P}]/gu, '');

for (const sample of samples) {
  for (const [way, set] of Object.entries(ways)) {
    const name = `${sample.name}-${way}`;
    try {
      const marks = set(sample, fonts);
      const file = writePages(marks, fonts);
      writeFileSync(path.join(folder, `${name}.pdf`), file);
      for (const at of marks.keys())
        writeFileSync(path.join(folder, `${name}-${String(at + 1)}.png`), pictureOf(file, at));
      const engine = createMupdfEngine();
      const read = readText(engine, engine.open(bytesSource(file)))
        .pages.join(' ')
        .split(/\s+/)
        .map(bare);
      engine.closeAll();
      const words = wordsOf(sample).map(bare).filter(Boolean);
      const left = [...read];
      const missing = words.filter((word) => {
        const at = left.indexOf(word);
        if (at >= 0) left.splice(at, 1);
        return at < 0;
      });
      console.log(
        `${name}: ${String(marks.length)} pages, ${String(file.length)} bytes, ${String(words.length - missing.length)} of ${String(words.length)} words read back${missing.length > 0 ? `, not: ${[...new Set(missing)].slice(0, 8).join(' ')}` : ''}`,
      );
    } catch (error) {
      console.log(`${name}: failed, ${error instanceof Error ? error.message : 'unknown'}`);
    }
  }
}
// What the engine has reserved for all of it. It never gives any back.
console.log(`Engine memory: ${String(Math.round(createMupdfEngine().memoryBytes() / 1e6))} MB, MuPDF ${String(typeof mupdf.Document)}`);
