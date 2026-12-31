import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { availableParallelism, freemem, tmpdir } from 'node:os';
import path from 'node:path';
import { deserialize, serialize } from 'node:v8';
import { layouts } from '../../fixtures/layouts.ts';
import { bytesSource, createMupdfEngine } from '../../packages/pdf-core/src/node.ts';
import {
  alike,
  kinds,
  looksAt,
  meanOf,
  missing,
  pagesOf,
  type Alike,
  type SeenFile,
} from './alike.ts';

/**
 * The yardstick for the layout of PDF to Word: every public file and four made ones become a Word file, Word
 * makes a PDF of each, and its pages are held against those of the source, one by one
 * (docs/tools/pdf-to-word.md, "How alike the pages are"). Needs a computer with Word, under the conditions
 * of D-205. It waits while another run has Word open.
 *
 *   node scripts/word/layout.ts <folder> [--match=<part of a name>,<another>] [--made] [--public] [--sample] [--against=<folder of an earlier run>]
 *
 * The folder keeps the Word files, the PDFs and "alike.json". "--made" takes the made files alone, in 15 seconds.
 * All public files take six minutes and a half. "--sample" takes every third of them under 2 MB, for the time of work. "--again" only
 * prints what the folder holds, and "--measure" compares its files again. "--text" writes the text alone,
 * without the layout. Of a file of over 40 pages, 40 are held against each other.
 *
 * With "--against", a Word file that is the same to the byte as in the earlier run is not opened again: its
 * PDF and its figures are taken from there. What was seen on the pages of the sources stays in
 * "<temp>/pdf-tools-layout" until the code that looks at them changes. "--fresh" does without both.
 * "--processes=4" takes less of the computer than the usual 8.
 */
const files = process.env.PUBLIC_FILES ?? path.resolve(import.meta.dirname, '../../public-files');
const flag = (name: string) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3);
const has = (name: string) => process.argv.includes(`--${name}`);

interface Source {
  readonly name: string;
  readonly isMade: boolean;
  readonly size: number;
}
interface Result {
  readonly name: string;
  readonly isMade: boolean;
  /** Of the source and of what Word shows. */
  readonly pages: number;
  readonly inWord: number;
  readonly alike: readonly Alike[];
}

const sourceOf = ({ name, isMade }: Pick<Source, 'name' | 'isMade'>): Uint8Array =>
  isMade
    ? layouts[name as keyof typeof layouts]()
    : new Uint8Array(readFileSync(path.join(files, `${name}.pdf`)));

/* ---- What a process of its own does for one file ---- */

async function convert(source: Source, folder: string): Promise<boolean> {
  const engine = createMupdfEngine();
  const id = engine.open(bytesSource(sourceOf(source)));
  const made = await (has('text') ? engine.toWord(id) : engine.toWordWithLayout(id));
  if (made.outcome !== 'done') return false;
  const bytes = new Uint8Array(await made.file.arrayBuffer());
  writeFileSync(path.join(folder, 'docx', `${source.name}.docx`), bytes);
  return true;
}

/** What looks at the pages. When it changes, what it saw before says nothing. */
function lookingCode(): string {
  const root = path.resolve(import.meta.dirname, '../..');
  const code = [
    'packages/reading/src',
    'packages/pdf-core/src/text',
    'packages/pdf-core/src/repair-arabic',
  ]
    .flatMap((folder) =>
      readdirSync(path.join(root, folder))
        .filter((name) => name.endsWith('.ts'))
        .map((name) => path.join(root, folder, name)),
    )
    .concat(path.join(import.meta.dirname, 'alike.ts'))
    .sort();
  const sum = createHash('sha256');
  for (const file of code) sum.update(readFileSync(file));
  return sum.digest('hex');
}

/** The pages of a source, which are the same in every run. */
function pagesOfSource(source: Source): SeenFile {
  const bytes = sourceOf(source);
  if (has('fresh')) return pagesOf(bytes);
  const key = createHash('sha256').update(bytes).update(lookingCode()).digest('hex');
  const cache = path.join(tmpdir(), 'pdf-tools-layout');
  const own = path.join(cache, key);
  if (existsSync(own)) return deserialize(readFileSync(own)) as SeenFile;
  const seen = pagesOf(bytes);
  mkdirSync(cache, { recursive: true });
  writeFileSync(own, serialize(seen));
  return seen;
}

function compare(source: Source, folder: string): Result {
  const before = pagesOfSource(source);
  const after = pagesOf(
    new Uint8Array(readFileSync(path.join(folder, 'pdf', `${source.name}.pdf`))),
    looksAt(before.count),
  );
  return {
    name: source.name,
    isMade: source.isMade,
    pages: before.count,
    inWord: after.count,
    alike: before.pages.flatMap((page, at) => {
      if (page === undefined) return [];
      const own = after.pages[at];
      return own === undefined ? missing(page) : alike(page, own);
    }),
  };
}

/* ---- All of them ---- */

function inProcess<T>(step: string, source: Source, folder: string): Promise<T | undefined> {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [
        '--disable-warning=ExperimentalWarning',
        ...[
          import.meta.filename,
          folder,
          `--step=${step}`,
          `--one=${JSON.stringify(source)}`,
          ...(has('text') ? ['--text'] : []),
          ...(has('fresh') ? ['--fresh'] : []),
        ],
      ],
      { stdio: ['ignore', 'pipe', 'inherit'] },
    );
    let said = '';
    child.stdout.on('data', (part: Buffer) => (said += part.toString()));
    child.on('close', () => {
      const line = said.split('\n').findLast((text) => text.startsWith('>'));
      resolve(line === undefined ? undefined : (JSON.parse(line.slice(1)) as T));
    });
  });
}

/** The largest first, so that none is left alone at the end. */
async function each<T>(step: string, sources: readonly Source[], folder: string): Promise<T[]> {
  const waiting = sources.toSorted((a, b) => b.size - a.size);
  const all: T[] = [];
  const work = async () => {
    for (let next = waiting.shift(); next !== undefined; next = waiting.shift()) {
      const result = await inProcess<T>(step, next, folder);
      if (result === undefined) console.log(`${step} failed: ${next.name}`);
      else all.push(result);
    }
  };
  const most = Math.min(
    Number(flag('processes') ?? 8),
    availableParallelism() / 2,
    (freemem() / 1024 ** 3 - 4) / 1,
  );
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(most)) }, work));
  return all;
}

const run = (command: string, args: readonly string[]) =>
  new Promise<{ code: number | null; said: string }>((resolve) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let said = '';
    for (const from of [child.stdout, child.stderr])
      from.on('data', (part: Buffer) => (said += part.toString()));
    child.on('close', (code) => {
      resolve({ code, said });
    });
  });

/** Word is open for one run at a time. Whoever comes second waits, for a quarter of an hour at most. */
async function exportWithWord(folder: string, docx: string): Promise<void> {
  for (let tries = 0; ; tries++) {
    const { code, said } = await run('powershell', [
      ...['-NoProfile', '-ExecutionPolicy', 'Bypass'],
      ...['-File', path.join(import.meta.dirname, 'open-in-word.ps1')],
      ...['-Folder', docx, '-Out', path.join(folder, 'word.json')],
      ...['-Pdf', path.join(folder, 'pdf'), '-Workers', '4', '-Seconds', '900'],
    ]);
    if (code === 0) return;
    if (!said.includes('Word is open') || tries >= 90) throw new Error(said);
    if (tries === 0) console.log('Word is open. Waiting for it.');
    await new Promise((resolve) => setTimeout(resolve, 10_000));
  }
}

const shown = (value: number | undefined) =>
  (value === undefined ? '-' : (value * 100).toFixed(0)).padStart(9);

function table(results: readonly Result[], earlier: readonly Result[]): string {
  const [arabic, latin] = [
    /constitution-ar|WHA7[56]|ca9692ar|cb4474ar|p1ar|M-618|wipo-pub-/,
    (one: Result) => !one.isMade && !arabic.test(one.name),
  ];
  const groups: [string, (one: Result) => boolean][] = [
    ...results
      .filter(({ isMade }) => isMade)
      .map(({ name }): [string, (one: Result) => boolean] => [name, (one) => one.name === name]),
    ['public, Arabic', (one) => !one.isMade && arabic.test(one.name)],
    ['public, others', latin],
  ];
  const rowsOf = (label: string, all: readonly Result[]) => {
    const [mean, equal] = [
      meanOf(all.flatMap((one) => one.alike)),
      all.filter(({ pages, inWord }) => pages === inWord).length,
    ];
    const pages =
      all.length === 1
        ? all.map((o) => `${String(o.pages)}>${String(o.inWord)}`)[0]
        : `${String(equal)}/${String(all.length)}`;
    return `${label.padEnd(26)}${(pages ?? '').padStart(9)}${kinds.map((kind) => shown(mean[kind])).join('')}`;
  };
  return [
    `${''.padEnd(26)}${'pages'.padStart(9)}${kinds.map((kind) => kind.padStart(9)).join('')}`,
    ...groups.flatMap(([name, isIn]) => {
      const [now, before] = [results.filter(isIn), earlier.filter(isIn)];
      if (now.length === 0) return [];
      return [
        ...(before.length === 0 ? [] : [rowsOf(`${name}, before`, before)]),
        rowsOf(name, now),
      ];
    }),
  ].join('\n');
}

const resultsIn = (of: string) =>
  JSON.parse(readFileSync(path.join(of, 'alike.json'), 'utf8')) as Result[];

const [folderSaid = ''] = process.argv.slice(2);
if (folderSaid === '' || folderSaid.startsWith('--')) throw new Error('Say a folder');
const folder = path.resolve(folderSaid);
const one = flag('one');
if (one !== undefined) {
  const source = JSON.parse(one) as Source;
  const result =
    flag('step') === 'convert' ? await convert(source, folder) : compare(source, folder);
  console.log(`>${JSON.stringify(result)}`);
} else if (has('again')) console.log(table(resultsIn(folder), []));
else {
  const match = flag('match') ?? '';
  const sources: Source[] = [
    ...(has('public') ? [] : Object.keys(layouts).map((name) => ({ name, isMade: true, size: 1 }))),
    ...(has('made')
      ? []
      : readdirSync(files)
          .filter((name) => name.endsWith('.pdf'))
          .map((name) => ({
            name: name.slice(0, -4),
            isMade: false,
            size: statSync(path.join(files, name)).size,
          }))),
  ]
    .filter(({ name }) => match.split(',').some((part) => name.includes(part)))
    .filter(({ size }, at) => !has('sample') || size === 1 || (at % 3 === 0 && size < 2 ** 21));
  const against = flag('against');
  const all = against === undefined ? [] : resultsIn(against);
  /** The figures of the earlier run come from the code that would look now. */
  const eye = (of: string) => path.join(of, 'looked.txt');
  const isSameEye =
    against !== undefined &&
    existsSync(eye(against)) &&
    readFileSync(eye(against), 'utf8') === lookingCode();
  /** The same Word file as in the earlier run, whose PDF and figures are there. */
  const isKnown = (name: string): boolean => {
    const [own, other] = [folder, against ?? folder].map((of) =>
      path.join(of, 'docx', `${name}.docx`),
    ) as [string, string];
    return (
      against !== undefined &&
      !has('measure') &&
      !has('fresh') &&
      isSameEye &&
      all.some((result) => result.name === name) &&
      existsSync(path.join(against, 'pdf', `${name}.pdf`)) &&
      [own, other].every((file) => existsSync(file)) &&
      readFileSync(own).equals(readFileSync(other))
    );
  };
  // Those of an earlier run in the same folder would be taken for new ones.
  for (const part of has('measure') ? [] : ['docx', 'pdf']) {
    const own = path.join(folder, part);
    mkdirSync(own, { recursive: true });
    for (const name of readdirSync(own).filter((file) => /\.(docx|pdf)$/.test(file)))
      rmSync(path.join(own, name));
  }
  if (!has('measure')) {
    await each<boolean>('convert', sources, folder);
    // Word gets only what is not the same as before.
    const waiting = path.join(folder, 'waiting');
    rmSync(waiting, { recursive: true, force: true });
    mkdirSync(waiting);
    for (const { name } of sources) {
      const docx = path.join(folder, 'docx', `${name}.docx`);
      if (existsSync(docx) && !isKnown(name))
        copyFileSync(docx, path.join(waiting, `${name}.docx`));
    }
    if (readdirSync(waiting).length > 0) await exportWithWord(folder, waiting);
    rmSync(waiting, { recursive: true });
    for (const { name } of sources.filter((own) => isKnown(own.name)))
      copyFileSync(
        path.join(against ?? '', 'pdf', `${name}.pdf`),
        path.join(folder, 'pdf', `${name}.pdf`),
      );
  }
  const made = sources.filter(({ name }) => existsSync(path.join(folder, 'pdf', `${name}.pdf`)));
  const none = sources.filter((own) => !made.includes(own)).map(({ name }) => name);
  const known = all.filter(({ name }) => made.some((own) => own.name === name) && isKnown(name));
  const results = [
    ...known,
    ...(await each<Result>(
      'compare',
      made.filter(({ name }) => !known.some((own) => own.name === name)),
      folder,
    )),
  ];
  writeFileSync(path.join(folder, 'alike.json'), JSON.stringify(results));
  writeFileSync(eye(folder), lookingCode());
  if (known.length > 0) console.log(`${String(known.length)} files are the same as before.`);
  const earlier = all.filter(({ name }) => results.some((own) => own.name === name));
  console.log(table(results, earlier));
  if (none.length > 0) console.log(`No Word file, or none that Word exported: ${none.join(', ')}`);
}
