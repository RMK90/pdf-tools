import {
  existsSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { delimiterOf } from './csv.ts';
import { categories, formatManifest, parseManifest, type ManifestRow } from './manifest.ts';

const repo = fileURLToPath(new URL('../..', import.meta.url));
export const defaultCorpus = path.join(repo, 'corpus');
export const defaultReports = path.join(repo, 'corpus-reports');

/** A problem that the person at the keyboard can solve. Shown without technical details. */
export class UserError extends Error {}

export const emptyLibrary = () =>
  new UserError(
    'The test library is empty. Put PDF files into the folders below corpus/, then run ' +
      '"pnpm corpus:scan". The steps are in docs/TEST_LIBRARY.md.',
  );

/** Runs a command and turns a UserError into a plain message. */
export async function command(action: () => void | Promise<void>): Promise<void> {
  try {
    await action();
  } catch (error) {
    const isOption = error instanceof TypeError && 'code' in error;
    if (!(error instanceof UserError || isOption)) throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}

export interface LibraryFile {
  readonly path: string;
  readonly category: string;
  readonly bytes: number;
}

export interface Listing {
  readonly files: LibraryFile[];
  /** Files that are neither a PDF nor something that belongs to one. */
  readonly otherFiles: number;
  readonly unknownFolders: number;
}

/** Lists all PDF files, with paths as the manifest has them. Only reads. */
export function listLibrary(corpus: string): Listing {
  const files: LibraryFile[] = [];
  let otherFiles = 0;
  const walk = (folder: string, category: string) => {
    for (const entry of readdirSync(path.join(corpus, folder), { withFileTypes: true })) {
      const file = `${folder}/${entry.name}`;
      if (entry.isDirectory()) walk(file, category);
      else if (/\.pdf$/i.test(entry.name)) {
        files.push({ path: file, category, bytes: statSync(path.join(corpus, file)).size });
      } else if (!/^\.|^thumbs\.db$|^desktop\.ini$|\.(txt|csv)$/i.test(entry.name)) otherFiles++;
    }
  };
  if (!existsSync(corpus)) return { files, otherFiles, unknownFolders: 0 };
  for (const category of Object.keys(categories)) {
    if (existsSync(path.join(corpus, category))) walk(category, category);
  }
  files.sort((a, b) => (a.path < b.path ? -1 : 1));
  const unknownFolders = readdirSync(corpus, { withFileTypes: true }).filter(
    (entry) => entry.isDirectory() && !entry.name.startsWith('.') && !(entry.name in categories),
  ).length;
  return { files, otherFiles, unknownFolders };
}

export interface Manifest {
  readonly rows: ManifestRow[];
  readonly problems: string[];
}

export function readManifest(corpus: string): Manifest | undefined {
  const file = path.join(corpus, 'manifest.csv');
  if (!existsSync(file)) return undefined;
  const text = readFileSync(file, 'utf8');
  // Old Excel versions save in a local character set, which would destroy Arabic for good.
  if (text.includes('\uFFFD')) {
    throw new UserError(
      'corpus/manifest.csv is not saved as UTF-8. In Excel, use "Save as" and choose "CSV UTF-8".',
    );
  }
  return parseManifest(text);
}

/** Replaces the manifest in one step, so that an interruption cannot leave half a file. */
export function writeManifest(corpus: string, rows: readonly ManifestRow[]): void {
  const file = path.join(corpus, 'manifest.csv');
  // Keeps the separator, because Excel shows only the one of the computer's language in columns.
  const delimiter = existsSync(file)
    ? delimiterOf(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
    : ',';
  const temporary = `${file}.new`;
  writeFileSync(temporary, formatManifest(rows, delimiter));
  try {
    renameSync(temporary, file);
  } catch {
    throw new UserError(
      'corpus/manifest.csv cannot be written. If it is open in Excel, close it and try again.',
    );
  }
}
