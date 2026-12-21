import { existsSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  command,
  defaultCorpus,
  emptyLibrary,
  listLibrary,
  readManifest,
  UserError,
} from './library.ts';
import { validateManifest } from './manifest.ts';

/** Looks for mistakes in corpus/manifest.csv. Usage: pnpm corpus:validate */
await command(() => {
  const { values } = parseArgs({ options: { corpus: { type: 'string', default: defaultCorpus } } });
  const { corpus } = values;
  const manifest = readManifest(corpus);
  if (manifest === undefined) throw emptyLibrary();

  const { rows } = manifest;
  const problems = [
    ...manifest.problems,
    ...validateManifest(rows, (file) => existsSync(path.join(corpus, file))),
  ];
  const listed = new Set(rows.map((row) => row.path));
  const unlisted = listLibrary(corpus).files.filter((file) => !listed.has(file.path)).length;
  if (unlisted > 0)
    problems.push(`${String(unlisted)} files are not listed. Run "pnpm corpus:scan".`);

  if (problems.length > 0) {
    throw new UserError(`${problems.join('\n')}\n\n${String(problems.length)} problems found.`);
  }
  console.log(`The manifest is correct: ${String(rows.length)} files.`);
});
