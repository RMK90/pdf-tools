import path from 'node:path';
import { unzipSync } from 'fflate';
import * as mupdf from 'mupdf';
import { readPdf } from './read-pdf.ts';

/** Why a result cannot be scored, in words for the owner. */
export class UnreadableResult extends Error {}

/**
 * The text of a result. A file can often be read in more than one way, for example a table from
 * the left or from the right. All of them are given, and the best one counts, so that a site never
 * loses points because of how this script reads.
 */
export function readResult(name: string, bytes: Uint8Array): readonly string[] {
  const kind = path.extname(name).toLowerCase();
  if (kind === '.txt') return [decodeText(bytes)];
  if (kind !== '.docx' && kind !== '.pdf') {
    throw new UnreadableResult(`files of the kind "${kind}" cannot be read, save it as .docx`);
  }
  try {
    return kind === '.docx' ? readDocx(bytes) : readPdf(bytes);
  } catch {
    throw new UnreadableResult('the file cannot be opened');
  }
}

/** Opens a PDF for a look at its pages. */
export function openPdf(bytes: Uint8Array): mupdf.Document {
  try {
    const document = mupdf.Document.openDocument(bytes, 'application/pdf');
    if (!document.needsPassword() && document.countPages() > 0) return document;
  } catch {
    // Said below.
  }
  throw new UnreadableResult('the file cannot be opened');
}

function decodeText(bytes: Uint8Array): string {
  const [first, second] = bytes;
  if (first === 0xff && second === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (first === 0xfe && second === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1256').decode(bytes);
  }
}

/** The text of a Word file, with the cells of its tables as stored and, if that differs, turned. */
export function readDocx(bytes: Uint8Array): readonly string[] {
  const files = unzipSync(bytes, { filter: ({ name }) => /^word\/[a-z]+\d*\.xml$/.test(name) });
  const main = files['word/document.xml'];
  if (main === undefined) throw new Error('This is no Word file');
  const parts = (kind: string) =>
    Object.keys(files)
      .filter((name) => new RegExp(`^word/${kind}\\d*\\.xml$`).test(name))
      .sort()
      .flatMap((name) => files[name] ?? []);
  const all = [...parts('header'), main, ...parts('footer')].map((part) =>
    new TextDecoder().decode(part),
  );
  const readings = [false, true].map((turns) =>
    all
      .map((xml) => textOfXml(xml, turns))
      .join('\n')
      .trim(),
  );
  return [...new Set(readings)];
}

const ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};
const unescapeXml = (text: string) =>
  text.replace(
    /&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi,
    (all, hex?: string, decimal?: string, name = '') => {
      if (hex !== undefined) return String.fromCodePoint(parseInt(hex, 16));
      if (decimal !== undefined) return String.fromCodePoint(Number(decimal));
      return ENTITIES[name as string] ?? all;
    },
  );

interface Table {
  isRightToLeft: boolean;
  cells: string[];
}

/**
 * Walks through the marks of a document. With "turns", the cells of a table that does not say it
 * runs from the right are read from the right: that is how someone sees such a table.
 */
function textOfXml(xml: string, turns: boolean): string {
  // The copy for programs that do not know the newer kind of text box.
  const marks =
    xml.replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, '').match(/<[^>]+>|[^<]+/g) ?? [];
  const tables: Table[] = [];
  // Text is collected in the innermost open cell, or in the document.
  const open: string[] = [''];
  const add = (text: string) => {
    open.push((open.pop() ?? '') + text);
  };
  let isText = false;
  for (const mark of marks) {
    if (!mark.startsWith('<')) {
      if (isText) add(unescapeXml(mark));
      continue;
    }
    const [, end = '', name = ''] = /^<(\/?)([\w:]+)/.exec(mark) ?? [];
    const isEnd = end === '/';
    if (name === 'w:t') isText = !isEnd && !mark.endsWith('/>');
    else if (name === 'w:tab' && !isEnd) add('\t');
    else if ((name === 'w:br' || name === 'w:cr') && !isEnd) add('\n');
    else if (name === 'w:noBreakHyphen') add('-');
    else if (name === 'w:p' && isEnd) add('\n');
    else if (name === 'w:txbxContent') add('\n');
    else if (name === 'w:tbl') {
      if (isEnd) tables.pop();
      else tables.push({ isRightToLeft: false, cells: [] });
    } else if (name === 'w:bidiVisual') {
      const table = tables.at(-1);
      if (table !== undefined) table.isRightToLeft = !/"(0|false|off)"/.test(mark);
    } else if (name === 'w:tc' && !mark.endsWith('/>')) {
      if (isEnd) tables.at(-1)?.cells.push(open.pop() ?? '');
      else open.push('');
    } else if (name === 'w:tr' && isEnd) {
      const table = tables.at(-1);
      if (table === undefined) continue;
      const cells = turns && !table.isRightToLeft ? table.cells.reverse() : table.cells;
      add(`${cells.map((cell) => cell.trim()).join('\t')}\n`);
      table.cells = [];
    }
  }
  return open.join('').trim();
}
