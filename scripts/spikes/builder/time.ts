import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setAsHtml } from './as-html.ts';
import { setByBlocks } from './by-blocks.ts';
import { ourFonts, writePages } from './pages.ts';
import { invoice, invoiceArabic, letter, letterArabic } from './samples.ts';

/**
 * How long one setting of a document takes, which a builder does while somebody types. Only on a computer
 * that does nothing else: node scripts/spikes/builder/time.ts [folder for the files]
 */
const fonts = ourFonts();
const folder = process.argv[2];
if (folder !== undefined) mkdirSync(folder, { recursive: true });
console.log('Document | way | pages | setting, ms | writing, ms (middle of 7, after 2 to warm up)');
for (const sample of [
  letter(3),
  letterArabic(3),
  letter(30),
  letterArabic(30),
  invoice(6),
  invoiceArabic(6),
  invoice(200),
  invoiceArabic(200),
]) {
  for (const [way, set] of [
    ['html', setAsHtml],
    ['blocks', setByBlocks],
  ] as const) {
    const [setting, writing]: [number[], number[]] = [[], []];
    let pages = 0;
    for (let round = 0; round < 9; round++) {
      const start = performance.now();
      const marks = set(sample, fonts);
      const done = performance.now();
      const file = writePages(marks, fonts);
      const end = performance.now();
      pages = marks.length;
      if (round === 0 && folder !== undefined)
        writeFileSync(path.join(folder, `${sample.name}-${way}.pdf`), file);
      if (round < 2) continue;
      setting.push(done - start);
      writing.push(end - done);
    }
    const middle = (times: number[]) => times.sort((a, b) => a - b)[3]?.toFixed(0) ?? '';
    console.log([sample.name, way, pages, middle(setting), middle(writing)].join(' | '));
  }
}
