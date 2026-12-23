import { zipSync, type Zippable } from 'fflate';
import { blobOf } from './blob.ts';

export interface ArchiveFile {
  readonly name: string;
  readonly bytes: Uint8Array;
}

/**
 * A ZIP of the files, in order, without compression: PDF files are compressed already, and storing
 * them is fast. Names that repeat get a number, so that every file arrives.
 */
export function zipFiles(files: readonly ArchiveFile[]): Blob {
  const entries: Zippable = {};
  for (const { name, bytes } of files) entries[unique(name, entries)] = [bytes, { level: 0 }];
  // fflate dates entries now unless told otherwise; a fixed date says nothing about the device.
  const archive = zipSync(entries, { mtime: new Date('1980-01-01T00:00:00Z') });
  return blobOf(archive, 'application/zip');
}

function unique(name: string, taken: Zippable): string {
  if (!(name in taken)) return name;
  const dot = name.lastIndexOf('.');
  const [base, extension] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
  for (let number = 2; ; number++) {
    const candidate = `${base} (${String(number)})${extension}`;
    if (!(candidate in taken)) return candidate;
  }
}
