import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { rightWords, wordsIn } from '../../public-files/arabic-words.ts';
import { textsOf } from '../arabic-text/readers.ts';
import { paragraphs } from './text.ts';

/**
 * How many words of "text.ts" come out right of files with one page, in five readers. The viewer of Chromium
 * and PDFium are asked apart: the one copies, the other gives the text of a page.
 */
export const readers = ['Viewer', 'PDFium', 'pdf.js', 'Xpdf', 'pdf-to-text'] as const;
export type Reader = (typeof readers)[number];
export const wanted = wordsIn(paragraphs.join(' '));

export interface Count {
  readonly right: number;
  readonly missing: readonly string[];
  readonly text: string;
}

const run = (command: string, args: readonly string[]) => {
  const { stdout, error } = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 2 ** 28 });
  if (error !== undefined) throw error;
  return stdout;
};

/** PDFIUM: a Python that has pypdfium2. XPDF: its "pdftotext", if it is not in the path. */
export async function countsOf(
  files: readonly Uint8Array[],
): Promise<Readonly<Record<Reader, Count>>[]> {
  const folder = mkdtempSync(path.join(tmpdir(), 'printed-'));
  try {
    const paths = files.map((bytes, at) => {
      const file = path.join(folder, `${String(at)}.pdf`);
      writeFileSync(file, bytes);
      return file;
    });
    const script = path.join(import.meta.dirname, '../own-files/pdfium.py');
    const pdfium = JSON.parse(run(process.env.PDFIUM ?? 'python', [script, ...paths])) as Record<
      string,
      string
    >;
    const xpdf = paths.map((file) =>
      run(process.env.XPDF ?? 'pdftotext', ['-enc', 'UTF-8', file, '-']),
    );
    const others = await textsOf(files);
    return paths.map((file, at) => {
      const text: Record<Reader, string> = {
        Viewer: others[at]?.Chrome ?? '',
        PDFium: pdfium[file] ?? '',
        'pdf.js': others[at]?.Firefox ?? '',
        Xpdf: xpdf[at] ?? '',
        'pdf-to-text': others[at]?.['pdf-to-text'] ?? '',
      };
      const counts = readers.map(
        (reader) => [reader, { ...rightWords(wanted, text[reader]), text: text[reader] }] as const,
      );
      return Object.fromEntries(counts) as unknown as Record<Reader, Count>;
    });
  } finally {
    rmSync(folder, { recursive: true });
  }
}
