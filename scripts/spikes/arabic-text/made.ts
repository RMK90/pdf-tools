import { arabicLines } from '../../../fixtures/arabic.ts';
import { brokenArabicPdf, brokenKinds } from '../../../fixtures/broken-arabic.ts';
import { bytesSource, createMupdfEngine } from '../../../packages/pdf-core/src/node.ts';
import { readers, textsOf } from './readers.ts';

/**
 * One made file for each way in which Arabic text comes out broken, before and after "repair-arabic", in
 * three readers. Prints how many of its lines are what a person reads, and fails when a repair made it
 * fewer: see docs/studies/arabic-text.md. Usage: node scripts/spikes/arabic-text/made.ts [--texts]
 */
const lines = arabicLines.map(({ source }) => source);
const rightLines = (text: string) => {
  const read = text.split(/\r?\n/).map((line) => line.trim().normalize('NFKC'));
  return lines.filter((line) => read.includes(line.normalize('NFKC'))).length;
};

const engine = createMupdfEngine();
const files: Uint8Array[] = [];
for (const kind of brokenKinds) {
  const before = brokenArabicPdf(kind);
  const result = engine.repairArabic(engine.open(bytesSource(before)));
  if (result.outcome === 'refused') throw new Error(`${kind.name}: ${result.reason}`);
  // Without a repair there is no copy, and people keep their file.
  const isDone = result.outcome === 'done';
  files.push(before, isDone ? new Uint8Array(await result.file.arrayBuffer()) : before);
}
engine.closeAll();

const texts = await textsOf(files);
console.log(`| Right lines of ${String(lines.length)} | ${readers.join(' | ')} |`);
console.log(`| --- |${' --- |'.repeat(readers.length)}`);
let fell = 0;
for (const [at, { title }] of brokenKinds.entries()) {
  const [before, after] = [texts[at * 2], texts[at * 2 + 1]];
  if (before === undefined || after === undefined) continue;
  const cells = readers.map((reader) => {
    const counts = [rightLines(before[reader]), rightLines(after[reader])] as const;
    if (counts[1] < counts[0]) fell++;
    return counts.join(' to ');
  });
  console.log(`| ${title} | ${cells.join(' | ')} |`);
  if (process.argv.includes('--texts'))
    for (const reader of readers) console.log(reader, before[reader], '\n  >>>\n', after[reader]);
}
if (fell > 0) {
  console.error(`${String(fell)} counts fell.`);
  process.exitCode = 1;
}
