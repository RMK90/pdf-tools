import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { bytesSource, createMupdfEngine } from '../../../packages/pdf-core/src/node.ts';
import { countsOf, readers, wanted } from './count.ts';

/**
 * Right words of the files that "pages.ts" made, before and after "repair-arabic", in five readers. Fails
 * when a count falls. See docs/studies/arabic-printed.md.
 *
 *   PDFIUM=<python with pypdfium2> node scripts/spikes/arabic-printed/read.ts <folder of the files> [--texts]
 */
const [folder = ''] = process.argv.slice(2);
const names = readdirSync(folder).filter((name) => name.endsWith('.pdf'));
const engine = createMupdfEngine();
const files: Uint8Array[] = [];
const says: string[] = [];
for (const name of names) {
  const before = new Uint8Array(readFileSync(path.join(folder, name)));
  const id = engine.open(bytesSource(before));
  const { letters, repairs, unreadable } = engine.arabicReport(id);
  const result = engine.repairArabic(id);
  engine.closeAll();
  if (result.outcome === 'refused') throw new Error(`${name}: ${result.reason}`);
  // Without a repair there is no copy, and people keep their file.
  const isDone = result.outcome === 'done';
  files.push(before, isDone ? new Uint8Array(await result.file.arrayBuffer()) : before);
  says.push([letters, repairs, unreadable].map(String).join(' | '));
}
const counts = await countsOf(files);
const head = [
  `Right words of ${String(wanted.length)}`,
  ...readers,
  'Signs',
  'Repaired',
  'Unreadable',
];
console.log(`| ${head.join(' | ')} |\n|${' --- |'.repeat(head.length)}`);
let fell = 0;
for (const [at, name] of names.entries()) {
  const [before, after] = [counts[at * 2], counts[at * 2 + 1]];
  if (before === undefined || after === undefined) continue;
  const cells = readers.map((reader) => {
    if (after[reader].right < before[reader].right) fell++;
    return `${String(before[reader].right)} to ${String(after[reader].right)}`;
  });
  console.log(`| ${[name.replace('.pdf', ''), ...cells, says[at] ?? ''].join(' | ')} |`);
  if (process.argv.includes('--texts'))
    for (const reader of readers) console.log(`--- ${reader}\n${before[reader].text}`);
}
if (fell > 0) {
  console.error(`${String(fell)} counts fell.`);
  process.exitCode = 1;
}
