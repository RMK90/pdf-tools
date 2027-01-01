import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createMupdfEngine } from '@pdf-tools/pdf-core/node';
import { setAsHtml } from './as-html.ts';
import { setByBlocks } from './by-blocks.ts';
import { shapeText } from '../../../packages/pdf-core/src/text/shape.ts';
import { ourFonts, pictureOf, writePages } from './pages.ts';
import { readBack } from './read-back.ts';
import { samples } from './samples.ts';

/**
 * Letters and invoices set in two ways, with their pages, size and the words that our "pdf-to-text" reads
 * back: node scripts/spikes/builder/set.ts <empty folder>
 */
const folder = process.argv[2];
if (folder === undefined) throw new Error('Name a folder for the files and pictures');
mkdirSync(folder, { recursive: true });

const fonts = ourFonts();
const ways = { html: setAsHtml, blocks: setByBlocks } as const;

for (const sample of samples) {
  for (const [way, set] of Object.entries(ways)) {
    const name = `${sample.name}-${way}`;
    try {
      const marks = set(sample, fonts);
      const file = writePages(marks, fonts);
      writeFileSync(path.join(folder, `${name}.pdf`), file);
      for (const at of marks.keys())
        writeFileSync(path.join(folder, `${name}-${String(at + 1)}.png`), pictureOf(file, at));
      const { words, missing } = readBack(file, sample);
      console.log(
        `${name}: ${String(marks.length)} pages, ${String(file.length)} bytes, ${String(words.length - missing.length)} of ${String(words.length)} words read back${missing.length > 0 ? `, not: ${[...new Set(missing)].slice(0, 8).join(' ')}` : ''}`,
      );
    } catch (error) {
      console.log(`${name}: failed, ${error instanceof Error ? error.message : 'unknown'}`);
    }
  }
}
// A number with a hyphen after Arabic text: the signs from left to right, as they stand on the page.
for (const [text, maxWidth] of [
  ['بموجب العرض رقم 2026-17 المرسل', undefined],
  ['بموجب العرض رقم 2026-17 المرسل', 100],
  ['بموجب العرض رقم \u20662026-17\u2069 المرسل', undefined],
] as const) {
  try {
    const { glyphs, lines } = shapeText(fonts, text, {
      size: 11,
      direction: 'rtl',
      align: 'start',
      ...(maxWidth === undefined ? {} : { maxWidth }),
    });
    const seen = glyphs
      .filter((glyph) => /[\d-]/.test(glyph.text))
      .sort((a, b) => a.x - b.x)
      .map((glyph) => glyph.text);
    console.log(
      `2026-17 on ${String(lines.length)} lines${text.includes('\u2066') ? ', isolated' : ''}: ${seen.join('')}`,
    );
  } catch (error) {
    console.log(`2026-17, isolated: failed, ${error instanceof Error ? error.message : 'unknown'}`);
  }
}
// What the engine has reserved for all of it. It never gives any back.
console.log(`Engine memory: ${String(Math.round(createMupdfEngine().memoryBytes() / 1e6))} MB`);
