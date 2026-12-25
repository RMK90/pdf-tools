// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- it declares modules, so there is nothing to import
/// <reference path="../../../packages/pdf-core/src/assets.d.ts" />
import * as mupdf from 'mupdf';
import arabicFont from '@expo-google-fonts/vazirmatn/400Regular/Vazirmatn_400Regular.ttf?url';
import latinFont from '@expo-google-fonts/noto-sans/400Regular/NotoSans_400Regular.ttf?url';
import { bytesSource } from '../../../packages/pdf-core/src/engine.ts';
import { createMupdfEngine } from '../../../packages/pdf-core/src/mupdf-engine.ts';
import { stampAll } from './bates.ts';
import { compare } from './compare.ts';
import { openPdf } from './open.ts';
import { redact, SAVE } from './redact.ts';
import { repair } from './repair.ts';
import { readText } from './text.ts';

export interface JobResult {
  readonly times: Record<string, number>;
  readonly memory: number;
  readonly result: string;
}

/** Runs one job on files, in a worker or on the page, and says how long each step took. */
export async function runJob(job: string, files: readonly Blob[]): Promise<JobResult> {
  const engine = createMupdfEngine();
  const times: Record<string, number> = {};
  const step = async <Result>(name: string, action: () => Result | Promise<Result>) => {
    const start = performance.now();
    const result = await action();
    times[name] = performance.now() - start;
    return result;
  };
  const [first, second] = await step('read', () =>
    Promise.all(files.map(async (file) => new Uint8Array(await file.arrayBuffer()))),
  );
  if (first === undefined) throw new Error('No file');
  const save = (document: mupdf.PDFDocument) => {
    const buffer = document.saveToBuffer(SAVE);
    const blob = new Blob([new Uint8Array(buffer.asUint8Array())]);
    buffer.destroy();
    return blob;
  };
  let result: string;
  if (job === 'text') {
    const document = await step('open', () => openPdf(first));
    const text = await step('work', () => {
      let all = '';
      for (let at = 0; at < document.countPages(); at++) {
        const page = document.loadPage(at);
        all += `${readText(page)}\n`;
        page.destroy();
      }
      return all;
    });
    result = `${String(text.length)} letters`;
  } else if (job === 'redact' || job === 'redact-all') {
    const document = await step('open', () => openPdf(first));
    const pages = document.countPages();
    const count = job === 'redact' ? Math.min(10, pages) : pages;
    // Through lines of text and across the picture.
    const areas = Array.from({ length: count }, (_, page) => ({
      page,
      rect: [80, 380, 300, 500] as mupdf.Rect,
    }));
    await step('work', () => redact(document, areas));
    const blob = await step('save', () => save(document));
    result = `${String(count)} areas, ${(blob.size / 1e6).toFixed(1)} MB`;
  } else if (job === 'repair') {
    const { document, wasDamaged } = await step('open', () => repair(first));
    await step('work', () => {
      for (let at = 0; at < document.countPages(); at++) document.loadPage(at).destroy();
    });
    const blob = await step('save', () => save(document));
    result = `${String(document.countPages())} pages, damaged ${String(wasDamaged || document.wasRepaired())}, ${(blob.size / 1e6).toFixed(1)} MB`;
  } else if (job === 'compare') {
    if (second === undefined) throw new Error('Two files are needed');
    const documents = await step('open', () => [openPdf(first), openPdf(second)] as const);
    const found = await step('work', () => compare(...documents));
    const changed = found.filter(
      ({ removed, added, picture }) => removed.length + added.length > 0 || picture > 0,
    );
    result = `${String(changed.length)} of ${String(found.length)} pages differ`;
  } else {
    const [arabic, latin] = await step('fonts', () =>
      Promise.all(
        [arabicFont, latinFont].map(
          async (url) => new Uint8Array(await (await fetch(url)).arrayBuffer()),
        ),
      ),
    );
    if (arabic === undefined || latin === undefined) throw new Error('No fonts');
    engine.useFonts({ arabic: bytesSource(arabic), latin: bytesSource(latin) });
    const id = await step('open', () => engine.open(bytesSource(first)));
    const { ids, last } = await step('work', () =>
      stampAll(engine, [id], { prefix: 'ABC-', suffix: '', length: 6, start: 1 }),
    );
    const blob = await step('save', () => engine.save(ids[0] ?? 0));
    result = `${last[0] ?? ''}, ${(blob.size / 1e6).toFixed(1)} MB`;
  }
  return { times, memory: engine.memoryBytes(), result };
}
