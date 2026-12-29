import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { namedLettersOf } from '../../packages/pdf-core/src/text/letters.ts';
import { readPage, textOf } from '../../packages/reading/src/index.ts';

/**
 * Whether a change of the rules in "packages/reading" makes a public file read worse. Keeps the text of
 * every page before the change, and shows after it which lines came and went. Whether they are better
 * is for a person to see. The 4,294 pages take under a minute. See docs/tools/pdf-to-text.md.
 *
 *   node scripts/public-files/texts.ts --save=<folder>
 *   node scripts/public-files/texts.ts --against=<folder>
 */
const files = process.env.PUBLIC_FILES ?? path.resolve(import.meta.dirname, '../../public-files');
const AT_A_TIME = 4;

function textsOf(name: string): string[] {
  const bytes = new Uint8Array(readFileSync(path.join(files, name)));
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  return Array.from({ length: document.countPages() }, (_, at) => {
    const page = document.loadPage(at) as mupdf.PDFPage;
    try {
      return textOf(readPage(namedLettersOf(mupdf, page)));
    } finally {
      page.destroy();
    }
  });
}

/** Lines of the first that the second does not have, as often as they are missing. */
function missing(from: string, other: string): string[] {
  const left = other.split('\n');
  return from.split('\n').filter((line) => {
    const at = left.indexOf(line);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
}

function differences(name: string, before: readonly string[], after: readonly string[]): string {
  const pages = after.flatMap((text, page) => {
    const old = before[page] ?? '';
    if (text === old) return [];
    const [gone, come] = [missing(old, text), missing(text, old)];
    const isOrder = gone.length + come.length === 0 ? ', only the order of lines' : '';
    return [
      `== ${name.slice(0, 60)}, page ${String(page + 1)}${isOrder}`,
      ...gone.map((line) => `  - ${line}`),
      ...come.map((line) => `  + ${line}`),
    ];
  });
  return pages.join('\n');
}

const [mode = '', one] = process.argv.slice(2);
const [, action, folder = ''] = /^--(save|against)=(.+)$/.exec(mode) ?? [];
if (action === undefined) throw new Error('Say --save=<folder> or --against=<folder>');
if (one !== undefined) {
  const [texts, kept] = [textsOf(one), path.join(folder, `${one}.json`)];
  if (action === 'save') writeFileSync(kept, JSON.stringify(texts));
  else if (existsSync(kept))
    console.log(differences(one, JSON.parse(readFileSync(kept, 'utf8')) as string[], texts));
  else throw new Error(`There is no text of ${one} from before`);
} else {
  mkdirSync(folder, { recursive: true });
  // The largest first, so that none is left alone at the end.
  const queue = readdirSync(files)
    .filter((name) => name.endsWith('.pdf'))
    .sort((a, b) => statSync(path.join(files, b)).size - statSync(path.join(files, a)).size);
  const [all, failed] = [queue.length, [] as string[]];
  let changed = 0;
  const next = (name: string) =>
    new Promise<void>((resolve) => {
      const child = spawn(process.execPath, [import.meta.filename, mode, name], {
        stdio: ['ignore', 'pipe', 'inherit'],
      });
      let output = '';
      child.stdout.setEncoding('utf8').on('data', (chunk: string) => (output += chunk));
      child.on('close', (code) => {
        if (code !== 0) failed.push(name);
        changed += output.match(/^== /gm)?.length ?? 0;
        if (output.trim() !== '') console.log(output.trim());
        resolve();
      });
    });
  await Promise.all(
    Array.from({ length: AT_A_TIME }, async () => {
      for (let name = queue.shift(); name !== undefined; name = queue.shift()) await next(name);
    }),
  );
  console.log(
    `${String(all)} files, ${String(failed.length)} failed. ` +
      (action === 'save' ? 'Kept.' : `${String(changed)} pages read differently.`),
  );
  if (failed.length > 0) process.exitCode = 1;
}
