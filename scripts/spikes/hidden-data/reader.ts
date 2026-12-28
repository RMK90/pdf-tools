import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readObjects, whereIs } from '../../../packages/pdf-core/test/second-reader.ts';

/** Reads a file without any code of the engine: the bytes, every object, and what Xpdf reads as text. */
export interface SecondLook {
  /** Where the word still is. */
  readonly places: readonly string[];
  /** Names that only stand in a file with something of this kind in it. */
  readonly keys: readonly string[];
  readonly text: string;
}

const KEYS = [
  'Info',
  'Metadata',
  'OCProperties',
  'EmbeddedFiles',
  'EmbeddedFile',
  'EF',
  'JavaScript',
  'JS',
  'Launch',
  'SubmitForm',
  'URI',
  'Thumb',
  'PieceInfo',
  'Prev',
  'Text',
  'Square',
  'FileAttachment',
  'V',
];

export function secondLook(file: Uint8Array, word: string): SecondLook {
  const raw = Buffer.from(file).toString('latin1');
  const objects = readObjects(file);
  // Objects in a compressed stream are data to that reader, so their names are read from there.
  const packed = objects.flatMap(({ body, data }) =>
    body.includes('/ObjStm') && data !== undefined ? [data.toString('latin1')] : [],
  );
  const trailers = [...raw.matchAll(/trailer([\s\S]*?)startxref/g)].map(([, one = '']) => one);
  const all = [...objects.map(({ body }) => body), ...packed, ...trailers].join('\n');
  return {
    places: [...(raw.includes(word) ? ['bytes'] : []), ...whereIs(file, word)],
    keys: KEYS.filter((key) => new RegExp(`/${key}(?![A-Za-z0-9])`).test(all)),
    text: xpdf(file),
  };
}

function xpdf(file: Uint8Array): string {
  const folder = mkdtempSync(path.join(tmpdir(), 'pt-hidden-'));
  try {
    const at = path.join(folder, 'file.pdf');
    writeFileSync(at, file);
    const { status, stdout, stderr } = spawnSync('pdftotext', ['-q', '-enc', 'UTF-8', at, '-'], {
      encoding: 'utf8',
    });
    if (status !== 0) throw new Error(`pdftotext: ${stderr}`);
    return stdout.replace(/\s+/g, ' ').trim();
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
