import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  command,
  defaultCorpus,
  emptyLibrary,
  listLibrary,
  readManifest,
  UserError,
  writeManifest,
} from './library.ts';
import { categories, mergeScan, type ScannedFile } from './manifest.ts';
import { defaultJobs, inParallel, runTask } from './pool.ts';

/**
 * Brings corpus/manifest.csv up to date with the files in the library.
 *
 *   pnpm corpus:scan
 *
 * Never touches the files themselves, nor what a person typed into the manifest.
 */
const TIMEOUT_MS = 120_000;
const MEMORY_LIMIT = 2 ** 31;

await command(async () => {
  const { values } = parseArgs({ options: { corpus: { type: 'string', default: defaultCorpus } } });
  const { corpus } = values;

  // Makes the folders on the first run, so that there is a place to put files.
  for (const category of Object.keys(categories)) {
    mkdirSync(path.join(corpus, category), { recursive: true });
  }
  const { files, otherFiles, unknownFolders } = listLibrary(corpus);
  if (unknownFolders > 0) {
    console.log(
      `${String(unknownFolders)} folders were left out. Known folders: ${Object.keys(categories).join(', ')}.`,
    );
  }
  if (otherFiles > 0) console.log(`${String(otherFiles)} files were left out: they are not PDFs.`);
  const manifest = readManifest(corpus) ?? { rows: [], problems: [] };
  if (manifest.problems.length > 0) {
    throw new UserError(
      `corpus/manifest.csv has mistakes, so it was not changed:\n${manifest.problems.join('\n')}`,
    );
  }
  if (files.length === 0) throw emptyLibrary();

  const known = new Map(manifest.rows.map((row) => [row.path, row]));
  const scanned = new Map<string, ScannedFile>(files.map((file) => [file.path, file]));
  const unclear = files.filter(({ path: file, bytes }) => {
    const row = known.get(file);
    return row?.bytes !== String(bytes) || row.pages === '' || row.kind === '';
  });

  let unopened = 0;
  await inParallel(unclear, defaultJobs, async (file) => {
    const task = {
      file: path.join(corpus, file.path),
      password: known.get(file.path)?.password ?? '',
      memoryLimit: MEMORY_LIMIT,
      work: { type: 'inspect' },
    } as const;
    unopened++;
    await runTask(task, TIMEOUT_MS, (message) => {
      if (message.type !== 'inspected') return;
      const { pages, pagesWithText } = message;
      unopened--;
      scanned.set(file.path, {
        ...file,
        pages,
        kind: pagesWithText * 2 >= pages ? 'digital' : 'scanned',
      });
    });
  });

  const rows = mergeScan(manifest.rows, [...scanned.values()]);
  writeManifest(corpus, rows);

  const gone = manifest.rows.filter((row) => !scanned.has(row.path)).length;
  console.log(
    `${String(rows.length - manifest.rows.length)} new files, ${String(rows.length)} in total.`,
  );
  if (unopened > 0) {
    console.log(
      `${String(unopened)} files could not be opened. Their rows have no page count. ` +
        'If a file has a password, type it into the manifest and scan again.',
    );
  }
  if (gone > 0) {
    console.log(`${String(gone)} rows have no file any more. "pnpm corpus:validate" lists them.`);
  }
});
