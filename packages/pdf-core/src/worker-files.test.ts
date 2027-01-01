import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

/** Every file of this package that a file loads, itself included, now or "at the start" alone. Types load nothing. */
function loadedBy(file: string, known = new Set<string>(), atStart = false): Set<string> {
  const url = new URL(file, import.meta.url).href;
  if (known.has(url)) return known;
  known.add(url);
  const source = readFileSync(new URL(url), 'utf8');
  for (const [, from = ''] of source.matchAll(
    /^(?:import|export) (?!type\b)[^;]*?'(\.[^']*\.ts)';$|\bimport\('(\.[^']*\.ts)'\)/gm,
  ))
    if (from !== '') loadedBy(new URL(from, url).href, known, atStart);
  if (atStart) return known;
  for (const [, from = ''] of source.matchAll(/\bimport\('(\.[^']*\.ts)'\)/g))
    loadedBy(new URL(from, url).href, known);
  return known;
}

const foldersOf = (worker: string) =>
  new Set([...loadedBy(worker)].map((url) => /\/src\/(?:(.*)\/)?/.exec(url)?.[1]));

test('each worker file holds only the parts of the engine that its tools need', () => {
  const checking = ['compare', 'inspect', 'redact'];
  const reading = ['blocks', 'docx', 'text-layer'];
  const small = foldersOf('./worker.ts');
  expect(small).toContain('compress');
  for (const folder of ['compare', 'inspect', ...reading, 'xlsx'])
    expect(small).not.toContain(folder);
  // Labels for copying are read with what reads the content of a page. Nothing of redacting itself.
  const content = ['content', 'fonts', 'shapes', 'walk'];
  expect(
    [...loadedBy('./worker.ts')]
      .flatMap((url) => /\/src\/redact\/(.*)\.ts$/.exec(url)?.[1] ?? [])
      .sort(),
  ).toEqual(content);

  const more = foldersOf('./worker-more.ts');
  for (const folder of checking) expect(more).toContain(folder);
  for (const folder of [...reading, 'xlsx']) expect(more).not.toContain(folder);

  const text = foldersOf('./worker-text.ts');
  for (const folder of [...reading, 'xlsx']) expect(text).toContain(folder);
  expect(text).not.toContain('inspect');

  // The tool that changes text of a file has a worker of its own, and no other one loads that code.
  // It also shows the file as a reader does.
  for (const own of ['lines', 'reader']) {
    expect(foldersOf('./worker-lines.ts')).toContain(own);
    for (const folders of [small, more, text]) expect(folders).not.toContain(own);
  }
  // It can leave hidden data out of what it saves, and neither compares files nor reads their layout.
  expect(foldersOf('./worker-lines.ts')).toContain('inspect');
  for (const folder of [...reading, 'xlsx'])
    expect(foldersOf('./worker-lines.ts')).not.toContain(folder);
});

test('no worker needs the engine before its message with the WebAssembly module comes', () => {
  // The script of the engine waits for that module, and the worker would never hear the message.
  for (const worker of ['worker', 'worker-more', 'worker-text', 'worker-lines']) {
    const early = [...loadedBy(`./${worker}.ts`, new Set(), true)].filter((url) =>
      /^import (?!type\b)[^;]*?'mupdf';$/m.test(readFileSync(new URL(url), 'utf8')),
    );
    expect(early, worker).toEqual([]);
  }
});
