import { readFileSync } from 'node:fs';
import { bytesSource, createMupdfEngine, fontFiles, lineFontFiles } from '@pdf-tools/pdf-core/node';
import { mapFonts } from '../../packages/pdf-core/src/text/font-set.ts';
import { mapLineFonts } from '../../packages/pdf-core/src/text/line-font-set.ts';
import { linesPdf } from '../../fixtures/letters-invoices.ts';
import { bytesOfFile, listed } from '../spikes/edit-text/files.ts';

/**
 * How long the engine takes to answer while somebody types in a line of a file (docs/tools/edit-pdf-line.md):
 * to read a page, to look at the first letter, and at each letter after it. The page itself never waits for it.
 * "in ours" is a letter that the font lacks: for the first one, the engine looks for a font of ours that is near.
 * Run it alone on the computer.
 *
 *   PDF_TOOLS_FILES=<main folder> node scripts/bench/type-lines.ts [part of a name]
 */
const BUDGET = 500;
const BUDGET_FIRST_IN_OURS = 1000;
/** Letters that few files have. */
const RARE = ['ż', 'ő', 'Ж'];
const sourceOf = (file: string) => bytesSource(new Uint8Array(readFileSync(file)));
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
  engine.useFonts(mapFonts(fontFiles, sourceOf));
  engine.useLineFonts(mapLineFonts(lineFontFiles, sourceOf));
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
  const inOurs = RARE.flatMap((letter) => {
    const change = { page, line: line.line, text: `${line.text.slice(0, -2)}${letter}` };
    const [answer, took] = timed(() => engine.tryLine(id, change, []));
    return answer.outcome === 'fits' && answer.ours !== undefined ? [took] : [];
  });
  const [firstInOurs = 0, ...nextInOurs] = inOurs;
  engine.close(id);
  return [
    {
      ...{ name: name.slice(0, 44), read, first, next: Math.max(...next) },
      ...{ firstInOurs, nextInOurs: Math.max(0, ...nextInOurs) },
    },
  ];
});
const worst = rows.toSorted(
  (a, b) => Math.max(b.next, b.firstInOurs) - Math.max(a.next, a.firstInOurs),
);
const shown = (value: number) => Math.round(value);
console.table(
  worst.slice(0, 15).map(({ name, read, first, next, firstInOurs, nextInOurs }) => ({
    ...{ file: name, 'read the page': shown(read) },
    ...{ 'first letter': shown(first), 'next letters, slowest': shown(next) },
    ...{ 'first in ours': shown(firstInOurs), 'next in ours': shown(nextInOurs) },
  })),
);
const over = rows.filter(
  ({ next, firstInOurs, nextInOurs }) =>
    Math.max(next, nextInOurs) > BUDGET || firstInOurs > BUDGET_FIRST_IN_OURS,
);
console.log(
  `${String(rows.length)} files, ${String(over.length)} over ${String(BUDGET)} ms, or ${String(BUDGET_FIRST_IN_OURS)} for the first in ours`,
);
if (over.length > 0) process.exitCode = 1;
