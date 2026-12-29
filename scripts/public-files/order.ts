import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { lettersOf } from '../../packages/pdf-core/src/text/letters.ts';
import { readPage, textOf, type Letter, type PageText } from '../../packages/reading/src/index.ts';

/**
 * How often the reading of a page goes back in the file: most programs write a page in the order in which
 * it is read, so columns that are mixed go back at every line. Says which pages a change of the rules
 * makes better or worse by that measure. It is a hint of where to look, no proof: some files write their
 * page numbers first, and others the cells of a table column by column. See docs/tools/pdf-to-text.md.
 *
 *   node scripts/public-files/order.ts <new.json> [<before.json>]
 */
const files = process.env.PUBLIC_FILES ?? path.resolve(import.meta.dirname, '../../public-files');
const AT_A_TIME = 4;
type Read = readonly [text: string, goesBack: number];

const middleOf = ({ left, right, top, bottom }: Letter) =>
  [(left + right) / 2, (top + bottom) / 2] as const;

function timesBack({ lines }: PageText, letters: readonly Letter[]): number {
  const byHeight = new Map<number, number[]>();
  for (const [at, letter] of letters.entries()) {
    if (letter.text.trim() === '' || letter.turn !== 0) continue;
    const height = Math.round(middleOf(letter)[1]);
    byHeight.set(height, [...(byHeight.get(height) ?? []), at]);
  }
  /** The first letter in the file that stands in this cell. */
  const firstIn = (words: PageText['lines'][number]['cells'][number]) =>
    Math.min(
      ...words.flatMap(({ box: [left, top, right, bottom] }) => {
        const inside: number[] = [];
        for (let height = Math.floor(top); height <= Math.ceil(bottom); height++)
          for (const at of byHeight.get(height) ?? []) {
            const [x, y] = middleOf(letters[at] as Letter);
            if (x >= left - 0.1 && x <= right + 0.1 && y >= top - 0.1 && y <= bottom + 0.1)
              inside.push(at);
          }
        return inside;
      }),
    );
  const places = lines.flatMap(({ cells }) => cells.map(firstIn)).filter(Number.isFinite);
  return places.filter((at, nth) => nth > 0 && at < (places[nth - 1] ?? 0)).length;
}

function readFile(name: string): Read[] {
  const bytes = new Uint8Array(readFileSync(path.join(files, name)));
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  return Array.from({ length: document.countPages() }, (_, at) => {
    const page = document.loadPage(at);
    const letters = lettersOf(page);
    page.destroy();
    const read = readPage(letters);
    return [textOf(read), timesBack(read, letters)] as const;
  });
}

const [into = '', before, one] = process.argv.slice(2);
if (into === '') throw new Error('Say where to write');
if (one !== undefined) {
  process.stdout.write(JSON.stringify(readFile(one)));
} else {
  const queue = readdirSync(files)
    .filter((name) => name.endsWith('.pdf'))
    .sort((a, b) => statSync(path.join(files, b)).size - statSync(path.join(files, a)).size);
  const all: Record<string, Read[]> = {};
  const next = (name: string) =>
    new Promise<void>((resolve, reject) => {
      const child = spawn(process.execPath, [import.meta.filename, into, '', name], {
        stdio: ['ignore', 'pipe', 'inherit'],
      });
      let output = '';
      child.stdout.setEncoding('utf8').on('data', (chunk: string) => (output += chunk));
      child.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`${name} could not be read`));
          return;
        }
        all[name] = JSON.parse(output) as Read[];
        resolve();
      });
    });
  await Promise.all(
    Array.from({ length: AT_A_TIME }, async () => {
      for (let name = queue.shift(); name !== undefined; name = queue.shift()) await next(name);
    }),
  );
  writeFileSync(into, JSON.stringify(all));
  const sum = (some: Readonly<Record<string, readonly Read[]>>) =>
    Object.values(some)
      .flat()
      .reduce((total, [, back]) => total + back, 0);
  console.log(`Goes back ${String(sum(all))} times`);
  if (before !== undefined) {
    const old = JSON.parse(readFileSync(before, 'utf8')) as Record<string, Read[]>;
    const changed = Object.entries(all).flatMap(([name, pages]) =>
      pages.flatMap(([text, back], page) => {
        const [oldText, oldBack] = old[name]?.[page] ?? ['', 0];
        return text === oldText ? [] : [{ name, page: page + 1, by: back - oldBack }];
      }),
    );
    const count = (is: (by: number) => boolean) =>
      String(changed.filter(({ by }) => is(by)).length);
    console.log(
      `Before ${String(sum(old))}. Pages: ${count((by) => by < 0)} better, ${count((by) => by === 0)} same, ${count((by) => by > 0)} worse`,
    );
    for (const { name, page, by } of changed.filter(({ by }) => by > 0))
      console.log(`${name.slice(0, 60)}, page ${String(page)}: ${String(by)} more`);
  }
}
