import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { bytesSource, createMupdfEngine } from '../../packages/pdf-core/src/node.ts';
import { readXlsx, shownNumber } from '../../packages/pdf-core/src/xlsx/read/workbook.ts';

/**
 * Puts every public file through PDF to Excel, and says how many sheets and numbers come of it and what
 * its own check finds. Numbers only (docs/tools/pdf-to-excel.md, "What was tried").
 *
 *   node scripts/public-files/excel.ts [part of a name] [--rows] [--save=<folder for the Excel files>]
 *     [--cells=<how many>]
 *
 * "--rows" makes sheets of whole pages. "--cells" shows so many cells that became numbers, and so many with
 * digits that stayed text, spread over all files, to read by hand. Each file has a process of its own, the
 * largest first.
 */
const folder = process.env.PUBLIC_FILES ?? path.resolve(import.meta.dirname, '../../public-files');
const flag = (name: string) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3);
const saveTo = flag('save');
const one = flag('one');
const wanted = Number(flag('cells') ?? 0);
const what = process.argv.includes('--rows') ? 'rows' : 'tables';

interface Result {
  readonly name: string;
  readonly pages: number;
  readonly outcome: string;
  readonly sheets: number;
  readonly numbers: number;
  /** Cells with a digit that are text. */
  readonly texts: number;
  readonly unsure: number;
  readonly differs: readonly string[];
  readonly cells: { readonly numbers: readonly string[]; readonly texts: readonly string[] };
}

const spread = (all: readonly string[], count: number) =>
  Array.from({ length: Math.min(count, all.length) }, (_, at) =>
    String(all[Math.floor(((at + 0.5) * all.length) / Math.min(count, all.length))]),
  );

async function tryOne(name: string): Promise<Result> {
  const engine = createMupdfEngine();
  const id = engine.open(bytesSource(new Uint8Array(readFileSync(path.join(folder, name)))));
  const pages = engine.pageCount(id);
  const made = await engine.toExcel(id, { what, name: 'Page {page}' });
  const none = { numbers: [], texts: [] };
  if (made.outcome !== 'done')
    return {
      ...{ name, pages, outcome: made.why, sheets: 0, numbers: 0, texts: 0, unsure: 0 },
      ...{ differs: [], cells: none },
    };
  if (saveTo !== undefined) {
    mkdirSync(saveTo, { recursive: true });
    const file = path.basename(name).replace(/\.pdf$/, '.xlsx');
    writeFileSync(path.join(saveTo, file), new Uint8Array(await made.file.arrayBuffer()));
  }
  const cells: { numbers: string[]; texts: string[] } = { numbers: [], texts: [] };
  for (const sheet of await readXlsx(made.file))
    for (const [place, cell] of sheet.cells) {
      const where = `${name.slice(0, 40)} ${sheet.name} ${place}`;
      if (cell.kind === 'number')
        cells.numbers.push(`${where}: ${shownNumber(cell.value, cell.format)}  [${cell.format}]`);
      else if (cell.kind === 'text' && /\p{Nd}/u.test(cell.text) && !sheet.bold.has(place))
        cells.texts.push(`${where}: ${JSON.stringify(cell.text.slice(0, 60))}`);
    }
  return {
    ...{ name, pages, outcome: 'done', sheets: made.sheets, numbers: made.numbers },
    texts: cells.texts.length,
    unsure: made.unsure.length,
    differs: made.differs.map(
      (own) =>
        `${String(own.page + 1)} (cells ${String(own.cells)}, numbers ${String(own.numbers)}, missing ${String(own.missing)}, added ${String(own.added)})`,
    ),
    cells: {
      numbers: spread(cells.numbers, 5),
      // Short ones: a sentence with a digit was never going to be a number.
      texts: spread(
        cells.texts.filter((text) => text.length < 120 && !/: ".*\p{L}{3}/u.test(text)),
        5,
      ),
    },
  };
}

/** A process of its own for each, so that a large file does not hold up the others. */
function inProcess(name: string): Promise<Result> {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [
        ...['--disable-warning=ExperimentalWarning', import.meta.filename, `--one=${name}`],
        ...(what === 'rows' ? ['--rows'] : []),
        ...(saveTo === undefined ? [] : [`--save=${path.resolve(saveTo)}`]),
      ],
      { stdio: ['ignore', 'pipe', 'ignore'] },
    );
    let said = '';
    child.stdout.on('data', (part: Buffer) => (said += part.toString()));
    child.on('close', () => {
      const line = said.split('\n').findLast((text) => text.startsWith('{'));
      resolve(
        line === undefined
          ? {
              ...{ name, pages: 0, outcome: 'failed', sheets: 0, numbers: 0, texts: 0, unsure: 0 },
              ...{ differs: [], cells: { numbers: [], texts: [] } },
            }
          : (JSON.parse(line) as Result),
      );
    });
  });
}

if (one !== undefined) console.log(JSON.stringify(await tryOne(one)));
else {
  const part = process.argv.slice(2).find((text) => !text.startsWith('--')) ?? '';
  const waiting = readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .map((name) => name.replaceAll('\\', '/'))
    .filter((name) => name.endsWith('.pdf') && name.includes(part))
    .map((name) => ({ name, size: statSync(path.join(folder, name)).size }))
    .toSorted((a, b) => b.size - a.size);
  const all: Result[] = [];
  const work = async () => {
    for (let next = waiting.shift(); next !== undefined; next = waiting.shift())
      all.push(await inProcess(next.name));
  };
  const processes = Number(
    process.env.AT_A_TIME ?? Math.max(1, Math.min(5, Math.floor(availableParallelism() / 2))),
  );
  await Promise.all(Array.from({ length: processes }, work));
  const sum = (count: (of: Result) => number) => all.reduce((total, of) => total + count(of), 0);
  all.sort((a, b) => a.name.localeCompare(b.name));
  for (const { name, outcome, sheets, numbers, texts, differs } of all) {
    const counts = `${String(sheets)} sheets, ${String(numbers)} numbers, ${String(texts)} texts with digits`;
    console.log(`${name.slice(0, 60)}: ${outcome === 'done' ? counts : outcome}`);
    for (const page of differs) console.log(`    differs: page ${page}`);
  }
  if (wanted > 0)
    for (const kind of ['numbers', 'texts'] as const)
      console.log(
        `\n${kind}\n${spread(
          all.flatMap(({ cells }) => cells[kind]),
          wanted,
        ).join('\n')}`,
      );
  console.log(
    [
      `\n${String(all.length)} files, ${String(sum(({ pages }) => pages))} pages`,
      `${String(all.filter(({ outcome }) => outcome === 'done').length)} Excel files with ${String(sum(({ sheets }) => sheets))} sheets`,
      `${String(all.filter(({ outcome }) => outcome === 'tables').length)} files without a table, ${String(all.filter(({ outcome }) => outcome === 'failed').length)} failed`,
      `${String(sum(({ numbers }) => numbers))} cells are numbers, ${String(sum(({ texts }) => texts))} with digits are text`,
      `${String(sum(({ differs }) => differs.length))} pages that differ`,
      `${String(sum(({ unsure }) => unsure))} pages with something that looked like a table`,
    ].join('\n'),
  );
}
