import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as mupdf from 'mupdf';
import { lettersOf } from '../../../packages/pdf-core/src/text/letters.ts';
import { readPage, textOf } from '../../../packages/reading/src/index.ts';

/** The three readers that a text layer is held against. How to install two of them: "read.ts". */
interface PdfJs {
  readonly getDocument: (from: object) => {
    readonly promise: Promise<{
      readonly numPages: number;
      readonly getPage: (page: number) => Promise<{
        readonly getTextContent: () => Promise<{
          readonly items: readonly { readonly str?: string; readonly hasEOL?: boolean }[];
        }>;
      }>;
    }>;
  };
}
// Named in a variable, since only who installed that folder has it.
const spike = process.env.OWN_FILES ?? path.join(import.meta.dirname, '../own-files');
const library = path.join(spike, 'node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const { getDocument } = (await import(pathToFileURL(library).href)) as PdfJs;

/** What Firefox finds. */
export async function pdfJs(bytes: Uint8Array): Promise<string> {
  const document = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  let text = '';
  for (let page = 1; page <= document.numPages; page++) {
    const { items } = await (await document.getPage(page)).getTextContent();
    text += items.map(({ str = '', hasEOL }) => str + (hasEOL === true ? '\n' : '')).join('');
    text += '\n';
  }
  return text;
}

/** What "pdf-to-text" finds. */
export function ours(bytes: Uint8Array): string {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  return Array.from({ length: document.countPages() }, (_, at) =>
    textOf(readPage(lettersOf(document.loadPage(at)))),
  ).join('\n');
}

/** What Chrome finds in each of these files, by their names. */
export function pdfiumOf(files: readonly string[]): Readonly<Record<string, string>> {
  const { stdout, stderr, error } = spawnSync(
    process.env.PDFIUM ?? 'python',
    [path.join(import.meta.dirname, '../own-files/pdfium.py'), ...files],
    { encoding: 'utf8', maxBuffer: 2 ** 28 },
  );
  if (error !== undefined || stdout === '') throw error ?? new Error(stderr);
  return JSON.parse(stdout) as Record<string, string>;
}
