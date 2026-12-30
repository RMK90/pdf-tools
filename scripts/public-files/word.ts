import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { bytesSource, createMupdfEngine } from '../../packages/pdf-core/src/node.ts';

/**
 * Puts every public file through PDF to Word, and says what its own check finds: pages that differ, and
 * pages on which a table became text. Numbers only (docs/tools/pdf-to-word.md, "What was tried").
 *
 *   node scripts/public-files/word.ts [part of a name] [--save=<folder for the Word files>]
 *
 * Each file has a process of its own, the largest first.
 */
const folder = process.env.PUBLIC_FILES ?? path.resolve(import.meta.dirname, '../../public-files');
const flag = (name: string) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3);
const saveTo = flag('save');
const one = flag('one');

interface Result {
  readonly name: string;
  readonly pages: number;
  readonly outcome: string;
  readonly differs: readonly number[];
  readonly tables: number;
}

async function tryOne(name: string): Promise<Result> {
  const engine = createMupdfEngine();
  const id = engine.open(bytesSource(new Uint8Array(readFileSync(path.join(folder, name)))));
  const pages = engine.pageCount(id);
  const made = await engine.toWord(id);
  if (made.outcome !== 'done')
    return { name, pages, outcome: made.outcome, differs: [], tables: 0 };
  if (saveTo !== undefined) {
    mkdirSync(saveTo, { recursive: true });
    const bytes = new Uint8Array(await made.file.arrayBuffer());
    writeFileSync(path.join(saveTo, name.replace(/\.pdf$/, '.docx')), bytes);
  }
  return {
    name,
    pages,
    outcome: 'done',
    differs: made.differs.map(({ page }) => page + 1),
    tables: made.tables.length,
  };
}

/** A file of its own for each, so that a large one does not hold up the others. */
function inProcess(name: string): Promise<Result> {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [
        ...['--disable-warning=ExperimentalWarning', import.meta.filename, `--one=${name}`],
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
          ? { name, pages: 0, outcome: 'failed', differs: [], tables: 0 }
          : (JSON.parse(line) as Result),
      );
    });
  });
}

if (one !== undefined) console.log(JSON.stringify(await tryOne(one)));
else {
  const part = process.argv.slice(2).find((text) => !text.startsWith('--')) ?? '';
  const waiting = readdirSync(folder)
    .filter((name) => name.endsWith('.pdf') && name.includes(part))
    .map((name) => ({ name, size: statSync(path.join(folder, name)).size }))
    .toSorted((a, b) => b.size - a.size);
  const all: Result[] = [];
  const work = async () => {
    for (let next = waiting.shift(); next !== undefined; next = waiting.shift())
      all.push(await inProcess(next.name));
  };
  const processes = Number(
    process.env.AT_A_TIME ?? Math.max(1, Math.min(6, Math.floor(availableParallelism() / 2))),
  );
  await Promise.all(Array.from({ length: processes }, work));
  const sum = (count: (of: Result) => number) => all.reduce((total, of) => total + count(of), 0);
  for (const { name, outcome, differs } of all.toSorted((a, b) => a.name.localeCompare(b.name)))
    if (outcome !== 'done' || differs.length > 0)
      console.log(`${name.slice(0, 70)}: ${outcome}, pages that differ: ${differs.join(' ')}`);
  console.log(
    [
      `${String(all.length)} files, ${String(sum(({ pages }) => pages))} pages`,
      `${String(all.filter(({ outcome }) => outcome === 'done').length)} Word files`,
      `${String(sum(({ differs }) => differs.length))} pages that differ`,
      `${String(sum(({ tables }) => tables))} pages with a table as text`,
    ].join('\n'),
  );
}
