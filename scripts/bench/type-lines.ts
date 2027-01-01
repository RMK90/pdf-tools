import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import { linesPdf } from '../../fixtures/letters-invoices.ts';
import { bytesOfFile, listed } from '../spikes/edit-text/files.ts';

/**
 * How long the engine takes to answer while somebody types in a line of a file (docs/tools/edit-pdf-line.md):
 * to read a page, to look at the first letter, and at each letter after it. The page itself never waits for it.
 * Run it alone on the computer.
 *
 *   PDF_TOOLS_FILES=<main folder> node scripts/bench/type-lines.ts [part of a name]
 */
const BUDGET = 500;
const [part = ''] = process.argv.slice(2);
const files = [
  { name: 'made letter', bytes: () => linesPdf() },
  ...listed().map((one) => ({ name: one.name, bytes: () => bytesOfFile(one) })),
].filter(({ name }) => name.includes(part));

const timed = <Result>(work: () => Result): readonly [Result, number] => {
  const start = performance.now();
  const result = work();
  return [result, performance.now() - start];
};
const rows = files.flatMap(({ name, bytes }) => {
  const engine = createMupdfEngine();
  const id = engine.open(bytesSource(bytes()));
  const page = Math.floor(engine.pageCount(id) / 2);
  const [{ lines }, read] = timed(() => engine.textLines(id, page));
  const line = lines.find(({ text, why }) => why === undefined && text.length > 12);
  if (line === undefined) return [];
  const answers = [1, 2, 3, 4, 5, 6].map((gone) => {
    const change = { page, line: line.line, text: line.text.slice(0, -gone) };
    return timed(() => engine.tryLine(id, change, []))[1];
  });
  const [first = 0, ...next] = answers;
  engine.close(id);
  return [{ name: name.slice(0, 44), read, first, next: Math.max(...next) }];
});
const worst = rows.toSorted((a, b) => b.next - a.next);
const shown = (value: number) => Math.round(value);
console.table(
  worst.slice(0, 15).map(({ name, read, first, next }) => ({
    ...{ file: name, 'read the page': shown(read) },
    ...{ 'first letter': shown(first), 'next letters, slowest': shown(next) },
  })),
);
const over = rows.filter(({ next }) => next > BUDGET);
console.log(`${String(rows.length)} files, ${String(over.length)} over ${String(BUDGET)} ms`);
if (over.length > 0) process.exitCode = 1;
