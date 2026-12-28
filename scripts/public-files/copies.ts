import { spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { availableParallelism, freemem } from 'node:os';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { differentAreas, withLooks } from '../../packages/pdf-core/src/compare/pictures.ts';
import { wordsOf } from '../../packages/pdf-core/src/text/words.ts';
import { bytesSource, createMupdfEngine } from '../../packages/pdf-core/src/node.ts';
import type { Mark } from '../../packages/pdf-core/src/engine.ts';
import type { Thing } from '../../packages/pdf-core/src/index.ts';
import { inspect } from '../../packages/tools/src/protection.ts';

/**
 * How many of the public files get a copy at the first press, from "inspect" with its defaults and from
 * "redact" with one word marked on each page. For "redact" the rest of each marked page must look as it
 * did, which the tool itself does not check. Numbers only, see docs/tools/inspect.md, "Real files".
 *
 *   node scripts/public-files/copies.ts [part of a name]
 *
 * Each file has a process of its own, so that one large file does not hold up the others.
 */
const folder = process.env.PUBLIC_FILES ?? path.resolve(import.meta.dirname, '../../public-files');
const ONE = '--one=';
/** Spread over the file, to meet every kind of page that it has. */
const MOST_PAGES = 12;

const defaults = inspect.options.parse({}) as Record<string, boolean>;
const isOn = (thing: string) => thing === 'versions' || defaults[thing] === true;

/** The word in the middle of each page, if it has any. */
function marksOn(document: mupdf.Document): Mark[] {
  const every = Math.max(1, document.countPages() / MOST_PAGES);
  const chosen = new Set(Array.from({ length: MOST_PAGES }, (_, at) => Math.floor(at * every)));
  return wordsOf(document, () => undefined).flatMap((words, page) => {
    if (!chosen.has(page)) return [];
    const word = words[Math.floor(words.length / 2)];
    return word === undefined ? [] : [{ page, box: word.box }];
  });
}

/** Pages on which something moved or went that was not marked. */
function movedPages(before: mupdf.Document, after: mupdf.Document, marks: readonly Mark[]) {
  return marks.filter(({ page, box }) => {
    const pages = [before.loadPage(page), after.loadPage(page)] as const;
    // A box that touches the letters beside it takes them too, and notes under it go.
    const room = {
      x: box.x - 0.02,
      y: box.y - 0.01,
      width: box.width + 0.04,
      height: box.height + 0.02,
    };
    const isSame = withLooks(
      mupdf,
      pages,
      (one, two) => differentAreas(one, two, [room], { mayMove: true }).length === 0,
    );
    for (const one of pages) one.destroy();
    return !isSame;
  }).length;
}

interface Result {
  readonly inspect: boolean;
  readonly redact: boolean;
  /** "redact" gave a copy, and nothing but the marked words went. */
  readonly still: boolean;
  readonly line: string;
}

async function tryOne(name: string): Promise<Result> {
  const bytes = new Uint8Array(readFileSync(path.join(folder, name)));
  const engine = createMupdfEngine();
  const id = engine.open(bytesSource(bytes));
  const count = engine.pageCount(id);
  const found = new Set<string>(engine.inspectFile(id).findings.map(({ thing }) => thing));
  for (let page = 0; page < count;) {
    const { findings, next } = engine.inspectPages(id, page, 1000);
    for (const { thing } of findings) found.add(thing);
    page = next;
  }
  const copy = engine.cleanCopy(id, [...found].filter(isOn) as Thing[]);
  const before = mupdf.Document.openDocument(bytes, 'application/pdf');
  const marks = marksOn(before);
  const redacted = marks.length === 0 ? undefined : engine.redact(id, marks, { colour: 'black' });
  let moved = 0;
  if (redacted?.outcome === 'done') {
    const result = new Uint8Array(await redacted.file.arrayBuffer());
    moved = movedPages(before, mupdf.Document.openDocument(result, 'application/pdf'), marks);
  }
  const said = (one: typeof copy | typeof redacted) =>
    one === undefined ? 'no text' : one.outcome === 'done' ? 'copy' : `none (${one.reason})`;
  const where =
    copy.outcome === 'refused'
      ? ` on page ${String((copy.page ?? 0) + 1)}, ${copy.kinds?.join(' and ') ?? ''}`
      : '';
  const isRedacted = redacted?.outcome === 'done';
  return {
    inspect: copy.outcome === 'done',
    redact: isRedacted,
    still: isRedacted && moved === 0,
    line: `${name.slice(0, 60)}: inspect ${said(copy)}${where}; redact ${said(redacted)}, ${String(moved)} of ${String(marks.length)} pages changed`,
  };
}

const apart = (name: string) =>
  new Promise<Result>((resolve) => {
    const child = spawn(process.execPath, [import.meta.filename, `${ONE}${name}`], {
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    let output = '';
    child.stdout.on('data', (chunk: Buffer) => (output += chunk.toString()));
    child.on('close', () => {
      const last = output.trim().split('\n').at(-1) ?? '';
      resolve(
        last.startsWith('{')
          ? (JSON.parse(last) as Result)
          : { inspect: false, redact: false, still: false, line: `${name.slice(0, 60)}: failed` },
      );
    });
  });

const [asked = ''] = process.argv.slice(2);
if (asked.startsWith(ONE)) {
  console.log(JSON.stringify(await tryOne(asked.slice(ONE.length))));
} else {
  const names = readdirSync(folder).filter((name) => name.endsWith('.pdf') && name.includes(asked));
  const queue = [...names];
  const results: Result[] = [];
  // Half of the processors, and a gigabyte for each.
  const beside = Math.min(availableParallelism() / 2, Math.floor(freemem() / 1e9), names.length);
  await Promise.all(
    Array.from({ length: Math.max(1, beside) }, async () => {
      for (let name = queue.shift(); name !== undefined; name = queue.shift()) {
        const result = await apart(name);
        results.push(result);
        console.log(result.line);
      }
    }),
  );
  const of = (key: 'inspect' | 'redact' | 'still') =>
    String(results.filter((one) => one[key]).length);
  console.log(
    `${String(results.length)} files. A copy from inspect: ${of('inspect')}. From redact: ${of('redact')}, and ${of('still')} with nothing else changed.`,
  );
}
