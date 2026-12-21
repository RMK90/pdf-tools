import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  command,
  defaultCorpus,
  defaultReports,
  emptyLibrary,
  readManifest,
  UserError,
} from './library.ts';
import { categories, hasValidId, validateManifest, type ManifestRow } from './manifest.ts';
import { defaultJobs, inParallel, runTask } from './pool.ts';
import {
  operationNames,
  renderReport,
  summarise,
  type FileResult,
  type OperationName,
  type OperationResult,
} from './report.ts';

/**
 * Runs engine operations on the test library and writes a report without any content.
 *
 *   pnpm corpus:run
 *   pnpm corpus:run --op merge --op extractText    only these operations
 *   pnpm corpus:run --category ar-digital          only this folder
 *   pnpm corpus:run --limit 20                     only the first 20 files
 *   pnpm corpus:run --resume                       go on with the run that was interrupted
 *
 * Also: --timeout <seconds per file>, --memory <MB per file>, --jobs <files at the same time>.
 */
interface RunOptions {
  readonly operations: readonly OperationName[];
  readonly categories: readonly string[];
  readonly limit?: number | undefined;
  readonly timeout: number;
  readonly memory: number;
}

await command(async () => {
  const { values } = parseArgs({
    options: {
      corpus: { type: 'string', default: defaultCorpus },
      reports: { type: 'string', default: defaultReports },
      op: { type: 'string', multiple: true },
      category: { type: 'string', multiple: true },
      limit: { type: 'string' },
      timeout: { type: 'string', default: '120' },
      memory: { type: 'string', default: '2048' },
      jobs: { type: 'string', default: String(defaultJobs) },
      resume: { type: 'boolean', default: false },
    },
  });
  const { corpus, reports } = values;
  const jobs = positive('jobs', values.jobs);

  const manifest = readManifest(corpus);
  if (manifest === undefined || manifest.rows.length === 0) throw emptyLibrary();
  // Ids go into the report, so they must be the ones that the scan made.
  const isUsable =
    manifest.problems.length === 0 &&
    manifest.rows.every(hasValidId) &&
    new Set(manifest.rows.map(({ id }) => id)).size === manifest.rows.length;
  if (!isUsable) {
    throw new UserError('corpus/manifest.csv has mistakes. "pnpm corpus:validate" lists them.');
  }
  const problems = validateManifest(manifest.rows, (file) => existsSync(path.join(corpus, file)));
  if (problems.length > 0) {
    console.log(
      `The manifest has ${String(problems.length)} problems. "pnpm corpus:validate" lists them.`,
    );
  }

  let folder: string;
  let options: RunOptions;
  if (values.resume) {
    folder = unfinishedRun(reports);
    options = JSON.parse(readFileSync(path.join(folder, 'run.json'), 'utf8')) as RunOptions;
  } else {
    options = {
      operations: withOpen(choose('op', values.op, operationNames)),
      categories: choose('category', values.category, Object.keys(categories)),
      limit: values.limit === undefined ? undefined : positive('limit', values.limit),
      timeout: positive('timeout', values.timeout),
      memory: positive('memory', values.memory),
    };
    folder = path.join(reports, new Date().toISOString().replaceAll(/[:.]/g, '-'));
    mkdirSync(folder, { recursive: true });
    writeFileSync(path.join(folder, 'run.json'), JSON.stringify(options, null, 2));
  }

  const rows = manifest.rows
    .filter(({ category }) => options.categories.includes(category))
    .slice(0, options.limit);
  if (rows.length === 0) throw new UserError('No file matches these options.');

  // One line per finished file, so that an interrupted run loses at most the files in progress.
  const log = path.join(folder, 'results.jsonl');
  const results = new Map(readResults(log).map((result) => [result.id, result]));
  writeFileSync(log, [...results.values()].map(toLine).join(''));

  const waiting = rows.filter(({ id }) => !results.has(id));
  await inParallel(waiting, jobs, async (row) => {
    const result = await check(row, corpus, options);
    results.set(row.id, result);
    appendFileSync(log, toLine(result));
    if (results.size % 10 === 0 || results.size === rows.length) {
      console.log(`${String(results.size)} of ${String(rows.length)} files`);
    }
  });

  const files = rows.flatMap(({ id }) => results.get(id) ?? []);
  const summary = summarise(files);
  const report = renderReport(summary);
  writeFileSync(path.join(folder, 'report.md'), report);
  // Written last: its presence marks the run as finished.
  writeFileSync(
    path.join(folder, 'report.json'),
    JSON.stringify({ options, summary, files }, null, 2),
  );
  console.log(`\n${report}\nSaved in corpus-reports/${path.basename(folder)}`);
});

function toLine(result: FileResult): string {
  return `${JSON.stringify(result)}\n`;
}

async function check(row: ManifestRow, corpus: string, options: RunOptions): Promise<FileResult> {
  const operations: Partial<Record<OperationName, OperationResult>> = {};
  let current: OperationName = 'open';
  let measured: Pick<FileResult, 'memoryBytes' | 'accuracy' | 'notScored'> = {};
  const start = performance.now();

  const task = {
    file: path.join(corpus, row.path),
    password: row.password,
    memoryLimit: options.memory * 1_000_000,
    work: {
      type: 'run',
      operations: options.operations,
      pages: row.pages === '' ? undefined : Number(row.pages),
      truthFile: row.ground_truth === '' ? undefined : path.join(corpus, row.ground_truth),
    },
  } as const;
  const ending = await runTask(task, options.timeout * 1000, (message) => {
    if (message.type === 'started') current = message.operation;
    if (message.type === 'finished') operations[message.operation] = message.result;
    if (message.type === 'measured') {
      measured = message.values;
    }
  });

  if (ending !== 'finished') {
    const ms = Math.round(performance.now() - start);
    // Whatever ran at that moment is to blame. Nothing after it was tried.
    operations[current] ??= { status: 'failed', ms, code: ending };
    for (const name of options.operations) operations[name] ??= { status: 'skipped' };
  }
  return { id: row.id, category: row.category, operations, ...measured };
}

/** The last line can be cut off if the computer was switched off. That file runs again. */
function readResults(log: string): FileResult[] {
  if (!existsSync(log)) return [];
  return readFileSync(log, 'utf8')
    .split('\n')
    .slice(0, -1)
    .map((line) => JSON.parse(line) as FileResult);
}

function unfinishedRun(reports: string): string {
  const folder = (existsSync(reports) ? readdirSync(reports).sort().reverse() : [])
    .map((name) => path.join(reports, name))
    .find(
      (name) =>
        existsSync(path.join(name, 'run.json')) && !existsSync(path.join(name, 'report.json')),
    );
  if (folder === undefined) throw new UserError('There is no interrupted run to go on with.');
  return folder;
}

/** Nothing can be done with a file before it is open. */
function withOpen(chosen: readonly OperationName[]): OperationName[] {
  return operationNames.filter((name) => name === 'open' || chosen.includes(name));
}

function choose<Name extends string>(
  option: string,
  chosen: readonly string[] | undefined,
  known: readonly Name[],
): readonly Name[] {
  if (chosen === undefined) return known;
  const unknown = chosen.filter((name) => !(known as readonly string[]).includes(name));
  if (unknown.length > 0) {
    throw new UserError(`Unknown value for --${option}. Possible values: ${known.join(', ')}.`);
  }
  return known.filter((name) => chosen.includes(name));
}

function positive(option: string, value: string): number {
  const number = Number(value);
  if (!(number > 0)) throw new UserError(`--${option} must be a number above 0.`);
  return number;
}
