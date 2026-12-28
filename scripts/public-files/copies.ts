import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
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

const tools = ['inspect', 'redact'] as const;
type Tool = (typeof tools)[number];
interface Result {
  readonly tool: Tool;
  readonly isDone: boolean;
  /** Only the marked words went. For "inspect" the tool itself makes sure. */
  readonly isStill: boolean;
  readonly line: string;
}

async function tryOne(tool: Tool, name: string): Promise<Result> {
  const bytes = new Uint8Array(readFileSync(path.join(folder, name)));
  const engine = createMupdfEngine();
  const id = engine.open(bytesSource(bytes));
  const say = (isDone: boolean, isStill: boolean, what: string) => ({
    tool,
    isDone,
    isStill,
    line: `${tool} ${name.slice(0, 60)}: ${what}`,
  });
  if (tool === 'inspect') {
    const found = new Set<string>(engine.inspectFile(id).findings.map(({ thing }) => thing));
    for (let page = 0; page < engine.pageCount(id);) {
      const { findings, next } = engine.inspectPages(id, page, 1000);
      for (const { thing } of findings) found.add(thing);
      page = next;
    }
    const copy = engine.cleanCopy(id, [...found].filter(isOn) as Thing[]);
    if (copy.outcome === 'done') return say(true, true, 'a copy');
    const { reason, page = 0, kinds = [] } = copy;
    return say(false, false, `none (${reason}), page ${String(page + 1)}, ${kinds.join(' and ')}`);
  }
  const before = mupdf.Document.openDocument(bytes, 'application/pdf');
  const marks = marksOn(before);
  if (marks.length === 0) return say(false, false, 'has no text to mark');
  const redacted = engine.redact(id, marks, { colour: 'black' });
  if (redacted.outcome === 'refused') return say(false, false, `none (${redacted.reason})`);
  const result = new Uint8Array(await redacted.file.arrayBuffer());
  const moved = movedPages(before, mupdf.Document.openDocument(result, 'application/pdf'), marks);
  return say(
    true,
    moved === 0,
    `a copy, ${String(moved)} of ${String(marks.length)} pages differ beside the mark`,
  );
}

const apart = (tool: Tool, name: string) =>
  new Promise<Result>((resolve) => {
    const child = spawn(process.execPath, [import.meta.filename, `${ONE}${tool}`, name], {
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    let output = '';
    child.stdout.on('data', (chunk: Buffer) => (output += chunk.toString()));
    child.on('close', () => {
      const last = output.trim().split('\n').at(-1) ?? '';
      const line = `${tool} ${name.slice(0, 60)}: failed`;
      resolve(
        last.startsWith('{')
          ? (JSON.parse(last) as Result)
          : { tool, isDone: false, isStill: false, line },
      );
    });
  });

const [asked = '', one = ''] = process.argv.slice(2);
const only = tools.find((tool) => asked === `${ONE}${tool}`);
if (only !== undefined) {
  console.log(JSON.stringify(await tryOne(only, one)));
} else {
  // The longest first, so that none is left alone at the end.
  const names = readdirSync(folder)
    .filter((name) => name.endsWith('.pdf') && name.includes(asked))
    .sort((a, b) => statSync(path.join(folder, b)).size - statSync(path.join(folder, a)).size);
  const queue = names.flatMap((name) => tools.map((tool) => [tool, name] as const));
  const results: Result[] = [];
  // Half of the processors, and a gigabyte for each.
  const beside = Math.min(availableParallelism() / 2, Math.floor(freemem() / 1e9), queue.length);
  await Promise.all(
    Array.from({ length: Math.max(1, beside) }, async () => {
      for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
        const result = await apart(...next);
        results.push(result);
        console.log(result.line);
      }
    }),
  );
  const count = (tool: Tool, key: 'isDone' | 'isStill') =>
    String(results.filter((result) => result.tool === tool && result[key]).length);
  console.log(
    `${String(names.length)} files. A copy from inspect: ${count('inspect', 'isDone')}. From redact: ${count('redact', 'isDone')}, and ${count('redact', 'isStill')} with nothing else changed.`,
  );
}
