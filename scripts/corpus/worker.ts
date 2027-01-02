import { readFileSync } from 'node:fs';
import { parentPort, workerData } from 'node:worker_threads';
import { countErrors } from '../arabic/cer.ts';
import type { Engine } from '../../packages/pdf-core/src/node.ts';
import { recognisedAs, sampleFor } from '../../fixtures/text-layer.ts';
import { blocksProblems } from '../../packages/reading/src/index.ts';
import type { FileResult, OperationName, OperationResult } from './report.ts';

/**
 * Works on one file and ends. A new worker for every file means that a crash, a hang or a memory
 * leak stays with the file that caused it, and that memory is measured per file.
 */
export interface Task {
  readonly file: string;
  readonly password: string;
  readonly memoryLimit: number;
  readonly work: InspectWork | RunWork;
}

/** Finds out what the manifest needs to know. */
interface InspectWork {
  readonly type: 'inspect';
}

interface RunWork {
  readonly type: 'run';
  readonly operations: readonly OperationName[];
  readonly pages: number | undefined;
  readonly truthFile: string | undefined;
}

export type Message =
  | { readonly type: 'inspected'; readonly pages: number; readonly pagesWithText: number }
  | { readonly type: 'started'; readonly operation: OperationName }
  | {
      readonly type: 'finished';
      readonly operation: OperationName;
      readonly result: OperationResult;
    }
  | {
      readonly type: 'measured';
      readonly values: Pick<FileResult, 'memoryBytes' | 'accuracy' | 'notScored'>;
    };

/** Thrown when an operation ends without an error but its result is wrong. */
class WrongResult extends Error {}

const { file, password, memoryLimit, work } = workerData as Task;
const post = (message: Message) => parentPort?.postMessage(message);

limitMemory(memoryLimit);
// Loaded after the limit is in place, because the engine reserves memory while it starts.
const { bytesSource, createMupdfEngine, EngineError, fontFiles, openFile, readText, things } =
  await import('@pdf-tools/pdf-core/node');

if (work.type === 'inspect') inspect(createMupdfEngine());
else await run(createMupdfEngine(), work);

/** The engine reports a refused request as "too-large", the same as at the limit of a browser. */
function limitMemory(limit: number): void {
  const PAGE = 65_536;
  // eslint-disable-next-line @typescript-eslint/unbound-method -- called with its own "this" below
  const { grow } = WebAssembly.Memory.prototype;
  WebAssembly.Memory.prototype.grow = function (this: WebAssembly.Memory, pages) {
    if (this.buffer.byteLength + pages * PAGE > limit) throw new RangeError('Memory limit');
    return grow.call(this, pages);
  };
}

function inspect(engine: Engine): void {
  const id = engine.open(openFile(file).source, password || undefined);
  const pages = engine.pageCount(id);
  let pagesWithText = 0;
  for (let page = 0; page < pages; page++) {
    if (hasUsableText(engine.extractText(id, page))) pagesWithText++;
  }
  post({ type: 'inspected', pages, pagesWithText });
}

/** A scanner may add a page number or a stamp as text, and a broken font gives unknown signs. */
function hasUsableText(text: string): boolean {
  const readable = text.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
  const unreadable = text.match(/[\uFFFD\p{Co}]/gu)?.length ?? 0;
  return readable >= 10 && readable > unreadable;
}

async function run(engine: Engine, { operations, pages, truthFile }: RunWork): Promise<void> {
  let id = 0;
  engine.useFonts({
    arabic: bytesSource(readFileSync(fontFiles.arabic)),
    latin: bytesSource(readFileSync(fontFiles.latin)),
    arabicBold: bytesSource(readFileSync(fontFiles.arabicBold)),
    latinBold: bytesSource(readFileSync(fontFiles.latinBold)),
  });
  let measured: Pick<FileResult, 'accuracy' | 'notScored'> = {};
  const expectPages = (document: number, expected: number) => {
    if (engine.pageCount(document) !== expected) throw new WrongResult('wrong-page-count');
  };

  /** Saved as the tools do it, it opens with the password of the file and has as many pages. */
  const expectSaved = async (changed: number, count = engine.pageCount(id)) => {
    const saved = await engine.save(changed, { protectLike: id }).arrayBuffer();
    engine.close(changed);
    const reopened = engine.open(bytesSource(new Uint8Array(saved)), password || undefined);
    expectPages(reopened, count);
    engine.close(reopened);
  };

  const actions: Record<OperationName, () => void | Promise<void>> = {
    open() {
      id = engine.open(openFile(file).source, password || undefined);
    },
    pageCount() {
      expectPages(id, pages ?? Math.max(1, engine.pageCount(id)));
    },
    renderPage() {
      engine.renderPage(id, 0, 1);
    },
    merge() {
      const merged = engine.merge([id, id]);
      expectPages(merged, engine.pageCount(id) * 2);
      engine.close(merged);
    },
    /** What the page tools do: every page, last first, each turned. */
    assemble() {
      const count = engine.pageCount(id);
      const pages = Array.from({ length: count }, (_, at) => ({
        document: id,
        page: count - 1 - at,
        rotation: 90,
      }));
      const assembled = engine.assemble(pages);
      expectPages(assembled, count);
      if (engine.pageSizes(assembled).length !== count) throw new WrongResult('wrong-page-count');
      engine.close(assembled);
    },
    /** The first and the last page once more, with their fields and marks. */
    async copyPages() {
      const count = engine.pageCount(id);
      await expectSaved(engine.openWithCopies(id, [0, count - 1]), count + 2);
    },
    /** What a split into single pages does, for the first pages. */
    assembleEach() {
      const pages = Array.from({ length: Math.min(engine.pageCount(id), 50) }, (_, page) => [page]);
      const parts = engine.assembleEach(id, pages);
      if (parts.length !== pages.length) throw new WrongResult('wrong-page-count');
      if (parts.some(({ size }) => size === 0)) throw new WrongResult('empty');
    },
    /** Parts of at most a third of the file, or single pages that are larger alone. */
    partsBySize() {
      const limit = Math.max(Math.ceil(engine.save(id).size / 3), 20_000);
      const { parts, tooLarge } = engine.partsBySize(id, limit);
      if (parts.flat().length !== engine.pageCount(id)) throw new WrongResult('wrong-page-count');
      const files = engine.assembleEach(id, parts);
      const isOver = ({ size }: Blob, at: number) =>
        size > limit && !tooLarge.includes(parts[at]?.[0] ?? -1);
      if (files.some(isOver)) throw new WrongResult('over-size');
    },
    async saveReopen() {
      const saved = new Uint8Array(await engine.save(id).arrayBuffer());
      const reopened = engine.open(bytesSource(saved), password || undefined);
      expectPages(reopened, engine.pageCount(id));
      engine.close(reopened);
    },
    extractText() {
      const count = engine.pageCount(id);
      for (let page = 0; page < count; page++) engine.extractText(id, page);
    },
    /** As the tool reads it (docs/tools/pdf-to-text.md), so this is the one whose errors count. */
    readText() {
      const { pages } = readText(engine, id);
      if (truthFile !== undefined) measured = score(pages.join('\n'), truthFile);
    },
    /** As the editor shows it: every page with its links, the bookmarks, and all text for a search. */
    reader() {
      const count = engine.pageCount(id);
      for (let page = 0; page < count; page++) {
        for (const { to } of engine.pageToRead(id, page).links) {
          if ('page' in to && to.page >= count) throw new WrongResult('page-missing');
        }
      }
      engine.outline(id);
      let read = 0;
      while (read < count) read = engine.textsFrom(id, read, 1000).next;
    },
    blocks() {
      const [problem] = blocksProblems(engine.documentBlocks(id));
      if (problem !== undefined) throw new WrongResult('not-by-the-contract');
    },
    /** The tool names pages that differ, so only a file that cannot be opened again is an error. */
    async word() {
      await engine.toWord(id);
    },
    /** Tables and, from the same reading, all lines. */
    async excel() {
      for (const what of ['tables', 'rows'] as const)
        await engine.toExcel(id, { what, name: 'Page {page}' });
    },
    /** A file and a copy that the engine saved are the same document. */
    async compare() {
      const copy = engine.open(
        bytesSource(new Uint8Array(await engine.save(id).arrayBuffer())),
        password || undefined,
      );
      const { total } = engine.compare(id, copy);
      engine.close(copy);
      if (total > 0) throw new WrongResult('different');
    },
    /** A band over the first page. The result was checked by the tool itself. */
    async redact() {
      const box = { x: 0.2, y: 0.1, width: 0.3, height: 0.2 };
      const result = engine.redact(id, [{ page: 0, box }], { colour: 'black' });
      if (result.outcome === 'refused') throw new WrongResult('refused');
      const bytes = new Uint8Array(await result.file.arrayBuffer());
      const redacted = engine.open(bytesSource(bytes), password || undefined);
      expectPages(redacted, engine.pageCount(id));
      engine.close(redacted);
    },
    /** All that the pages do not show, and a copy without it. The tool compared the copy itself. */
    async inspect() {
      const count = engine.pageCount(id);
      engine.inspectFile(id);
      for (let page = 0; page < count;) page = engine.inspectPages(id, page, 1000).next;
      const result = engine.cleanCopy(id, things);
      if (result.outcome === 'refused') throw new WrongResult('refused');
      const bytes = new Uint8Array(await result.file.arrayBuffer());
      const copy = engine.open(bytesSource(bytes), password || undefined);
      expectPages(copy, count);
      engine.close(copy);
    },
    /** The tables of fonts with Arabic letters written anew. The tool compared the copy itself. */
    async 'repair-arabic'() {
      const { repairs } = engine.arabicReport(id);
      const result = engine.repairArabic(id);
      if (result.outcome === 'refused') throw new WrongResult('refused');
      if (repairs > 0 !== (result.outcome === 'done')) throw new WrongResult('refused');
      if (result.outcome === 'nothing') return;
      const bytes = new Uint8Array(await result.file.arrayBuffer());
      const repaired = engine.open(bytesSource(bytes), password || undefined);
      expectPages(repaired, engine.pageCount(id));
      engine.close(repaired);
    },
    /** Made up words over pages without text. The tool reads and compares the copy itself. */
    async 'text-layer'() {
      const sizes = engine.pageSizes(id);
      const samples = engine.textOnPages(id).flatMap((state, page) => {
        const [width, height] = sizes[page] ?? [1, 1];
        return state === 'none' || state === 'few' ? [sampleFor(page, width, height)] : [];
      });
      if (samples.length === 0) return;
      const result = engine.addTextLayer(id, recognisedAs(...samples));
      if (result.outcome !== 'done') throw new WrongResult(result.outcome);
      const bytes = new Uint8Array(await result.file.arrayBuffer());
      const layered = engine.open(bytesSource(bytes), password || undefined);
      expectPages(layered, engine.pageCount(id));
      engine.close(layered);
    },
    /** Every page as a small picture. Large pages are refused at a high resolution, so not here. */
    renderPicture() {
      const count = engine.pageCount(id);
      for (let page = 0; page < count; page++) {
        const picture = engine.renderPicture(id, page, { format: 'jpg', dpi: 72 });
        if (picture.size === 0) throw new WrongResult('empty');
      }
    },
    async protect() {
      const lock = { password: 'secret', forbid: { print: true, copy: false, edit: true } };
      const bytes = new Uint8Array(await engine.protect(id, lock).arrayBuffer());
      const locked = engine.open(bytesSource(bytes), 'secret');
      expectPages(locked, engine.pageCount(id));
      engine.close(locked);
    },
    async unlock() {
      const bytes = new Uint8Array(await engine.unlock(id).file.arrayBuffer());
      // Fails if it still needed a password.
      const unlocked = engine.open(bytesSource(bytes));
      expectPages(unlocked, engine.pageCount(id));
      engine.close(unlocked);
    },
    async stamp() {
      const last = engine.pageCount(id) - 1;
      const text = { type: 'text', text: 'صفحة 1', size: 12, color: [0, 0, 0] } as const;
      const stamped = engine.stamp(
        id,
        [{ ...text, direction: 'rtl', align: 'start' }],
        [0, last].map((page) => ({ content: 0, page, at: [20, 20] as const, opacity: 0.5 })),
      );
      await expectSaved(stamped);
    },
    /** Over the first and the last page. */
    async annotate() {
      const last = engine.pageCount(id) - 1;
      const line = { color: [0.7, 0, 0], line: 2 } as const;
      const pages = [...new Set([0, last])];
      const annotated = engine.annotate(
        id,
        [],
        pages.flatMap((page) => [
          { page, kind: 'arrow', from: [20, 20], to: [90, 60], ...line } as const,
          {
            ...{ page, kind: 'box', fill: 'yellow', ...line },
            area: { x: 20, y: 70, width: 60, height: 30 },
          } as const,
          { page, kind: 'note', color: line.color, at: [20, 110], text: 'ملاحظة' } as const,
        ]),
      );
      await expectSaved(annotated);
    },
    /** The marks that the file has: every second one goes, and the others are moved, recoloured and given other words. */
    async changeMarks() {
      const { pages } = engine.marksFrom(id, 0, 2000);
      const changes = pages.slice(0, 20).flatMap(({ page }) =>
        engine.marksOn(id, page).map(({ id: mark, can }, at) =>
          at % 2 === 0
            ? { page, id: mark, isRemoved: true }
            : {
                ...{ page, id: mark },
                ...(can.move && { by: [5, 5] as const }),
                ...(can.recolour && { color: [0, 0.3, 0.8] as const }),
                ...(can.note && { text: 'ملاحظة' }),
              },
        ),
      );
      await expectSaved(engine.changeMarks(id, changes));
    },
    async addText() {
      const last = engine.pageCount(id) - 1;
      const text = { type: 'text', size: 12, direction: 'auto', align: 'start' } as const;
      const boxes = ['Name: محمد 12', 'سطر أول\nand a second'].map(
        (typed, at) =>
          ({
            ...text,
            text: typed,
            bold: at === 1,
            color: [0, 0, 0],
            background: [1, 1, 1],
          }) as const,
      );
      const places = [0, last].flatMap((page) =>
        boxes.map((_, content) => ({
          content,
          page,
          at: [20, 20 + content * 40] as const,
          isContent: true,
        })),
      );
      await expectSaved(engine.stamp(id, boxes, places));
    },
    /**
     * On the first page with a line that can be changed, two lines lose their first word: that always fits, and
     * no font lacks a letter for it. The engine compares the pages itself.
     */
    async changeLines() {
      const count = Math.min(engine.pageCount(id), 20);
      for (let page = 0; page < count; page++) {
        const changes = engine
          .textLines(id, page)
          .lines.filter(({ text, why }) => why === undefined && text.includes(' '))
          .slice(0, 2)
          .map(({ line, text }) => ({ page, line, text: text.slice(text.indexOf(' ') + 1) }));
        if (changes.length === 0) continue;
        const changed = engine.changeLines(id, changes);
        const saved = new Uint8Array(await engine.save(changed, { protectLike: id }).arrayBuffer());
        const pages = [{ page, from: page, changes }];
        const { isAsPromised } = engine.lookAtLines(id, bytesSource(saved), pages, {
          document: changed,
          isMoved: false,
        });
        if (!isAsPromised) throw new WrongResult('refused');
        await expectSaved(changed);
        return;
      }
    },
    /** Every text field that may be changed gets a value, and is then made part of the page. */
    async fillForm() {
      const { fields } = engine.formFields(id);
      const texts = fields.filter(({ type }) => type === 'text');
      const values: Record<string, string> = {};
      for (const { key } of texts) values[key] = 'أ1';
      await expectSaved(engine.fillForm(id, values, { flatten: true }));
    },
    async flatten() {
      await expectSaved(engine.flatten(id, { forms: true, annotations: true }));
    },
    /** The first page, down to its content. */
    async crop() {
      const [box] = engine.contentBoxes(id, [0]);
      await expectSaved(engine.crop(id, box === undefined ? [] : [{ page: 0, box }]));
    },
    /** Every page, by a quarter. */
    async turn() {
      const turns = engine.pageSizes(id).map((_, page) => ({ page, by: 90 }));
      await expectSaved(engine.turn(id, turns));
    },
    async properties() {
      const removed = engine.setProperties(id, 'remove');
      if (Object.values(engine.properties(removed)).some((text) => text !== '')) {
        throw new Error('Properties are left');
      }
      await expectSaved(removed);
    },
    /** Whatever it says, a file that opens for the other tools must not come back with fewer pages. */
    async repair() {
      const damaged = engine.openDamaged(openFile(file).source, password || undefined);
      const result = engine.repair(damaged);
      engine.close(damaged);
      if (result.outcome === 'nothing') throw new WrongResult('empty');
      if (!('file' in result)) return;
      const bytes = new Uint8Array(await result.file.arrayBuffer());
      const repaired = engine.open(bytesSource(bytes), password || undefined);
      expectPages(repaired, engine.pageCount(id));
      engine.close(repaired);
    },
    /** The rules of docs/tools/compress.md: never larger, the same pages, the same text. */
    async compress() {
      const { file: result } = engine.compress(id, { preset: 'balanced' }, () => undefined);
      if (result.size > readFileSync(file).length) throw new WrongResult('larger');
      const bytes = new Uint8Array(await result.arrayBuffer());
      const compressed = engine.open(bytesSource(bytes), password || undefined);
      const count = engine.pageCount(id);
      expectPages(compressed, count);
      for (let page = 0; page < count; page++) {
        if (engine.extractText(compressed, page) !== engine.extractText(id, page)) {
          throw new WrongResult('text-changed');
        }
      }
      engine.close(compressed);
    },
  };

  let isOpen = true;
  for (const operation of operations) {
    if (!isOpen) {
      post({ type: 'finished', operation, result: { status: 'skipped' } });
      continue;
    }
    post({ type: 'started', operation });
    const start = performance.now();
    const elapsed = () => Math.round((performance.now() - start) * 10) / 10;
    let result: OperationResult;
    try {
      await actions[operation]();
      result = { status: 'passed', ms: elapsed() };
    } catch (error) {
      result = { status: 'failed', ms: elapsed(), code: codeOf(error) };
      if (operation === 'open') isOpen = false;
    }
    post({ type: 'finished', operation, result });
  }
  post({ type: 'measured', values: { memoryBytes: engine.memoryBytes(), ...measured } });
}

function score(text: string, truthFile: string): Pick<FileResult, 'accuracy' | 'notScored'> {
  // Tables and bank statements have a CSV as ground truth. Later tools will use those.
  if (!truthFile.toLowerCase().endsWith('.txt')) return { notScored: 'not-a-text-file' };
  const accuracy = countErrors(readFileSync(truthFile, 'utf8'), text);
  return accuracy === undefined ? { notScored: 'too-long' } : { accuracy };
}

/** Only fixed words leave the worker. Messages can quote the document or name the file. */
function codeOf(error: unknown): string {
  if (error instanceof EngineError) return error.code;
  if (error instanceof WrongResult) return error.message;
  if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return 'file-missing';
  return 'unexpected-error';
}
