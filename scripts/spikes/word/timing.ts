import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { publicFiles } from './files.ts';
import { partsOf } from './page.ts';
import { planPages } from './plan.ts';

/**
 * Time and memory of structured text with each set of options, and of the whole prototype, in Node. Each
 * case runs in a process of its own, one after the other, so that memory does not add up.
 * Usage: node scripts/spikes/word/timing.ts [--tiny]. Run it when nothing else runs.
 */
const files: readonly [string, string][] = [
  ['ca9692ar', 'www-fao-org-3-ca9692ar-ca9692ar-pdf'],
  ['p17', 'www-irs-gov-pub-irs-pdf-p17-pdf'],
  ['mcs2024', 'pubs-usgs-gov-periodicals-mcs2024-mcs2024-pdf'],
  ['ukpga-2018', 'www-legislation-gov-uk-ukpga-2018-12-pdfs-ukpga-20180012-en-pdf'],
];
const sets: Readonly<Record<string, string>> = {
  'as pdf-to-text': 'preserve-whitespace,ignore-actualtext',
  vectors: 'preserve-whitespace,ignore-actualtext,vectors',
  'paragraph-break': 'preserve-whitespace,paragraph-break',
  segment: 'preserve-whitespace,segment',
  'table-hunt': 'preserve-whitespace,segment,paragraph-break,table-hunt',
  structured: 'preserve-whitespace,ignore-actualtext,structured',
  prototype: '',
};
const MOST_PAGES = 50;
const RUNS = 3;
/** A case that takes longer than this is stopped and named. */
const MOST_MS = 20_000;
/** After this, no case begins, so that the whole ends in five minutes. */
const WHOLE_MS = 280_000;

const [mode, file, options, pages] = process.argv.slice(2);
if (mode === 'one') one(file ?? '', options ?? '', Number(pages));
else all(mode === '--tiny');

function one(name: string, chosen: string, most: number): void {
  const document = mupdf.Document.openDocument(
    readFileSync(path.join(publicFiles, `${name}.pdf`)),
    'application/pdf',
  );
  const count = Math.min(most, document.countPages());
  const start = performance.now();
  for (let page = 0; page < count; page++) {
    if (chosen === '') {
      planPages([partsOf(document, page + 1)]);
      continue;
    }
    const loaded = document.loadPage(page);
    const text = loaded.toStructuredText(chosen);
    text.asJSON();
    text.destroy();
    loaded.destroy();
  }
  const ms = performance.now() - start;
  console.log(JSON.stringify({ count, ms, mb: process.resourceUsage().maxRSS / 1024 }));
}

function all(isTiny: boolean): void {
  const start = performance.now();
  console.log(
    'file | options | pages | ms per page, middle of the runs | most memory of the process, MB',
  );
  for (const [name, own] of isTiny ? files.slice(0, 1) : files)
    for (const [label, chosen] of Object.entries(sets)) {
      if (performance.now() - start > WHOLE_MS) {
        console.log(`${name} | ${label} | not run, the time was over`);
        continue;
      }
      const runs = Array.from({ length: isTiny ? 1 : RUNS }, () => {
        if (performance.now() - start > WHOLE_MS) return undefined;
        const { stdout } = spawnSync(
          process.execPath,
          [import.meta.filename, 'one', own, chosen, String(isTiny ? 2 : MOST_PAGES)],
          { encoding: 'utf8', timeout: MOST_MS },
        );
        const last = stdout.trim().split('\n').at(-1) ?? '';
        return last.startsWith('{')
          ? (JSON.parse(last) as { count: number; ms: number; mb: number })
          : undefined;
      }).filter((run) => run !== undefined);
      const middle = runs.toSorted((a, b) => a.ms - b.ms)[Math.floor(runs.length / 2)];
      console.log(
        middle === undefined
          ? `${name} | ${label} | stopped after ${String(MOST_MS / 1000)} s`
          : `${name} | ${label} | ${String(middle.count)} | ${(middle.ms / middle.count).toFixed(1)} | ${middle.mb.toFixed(0)}`,
      );
    }
}
